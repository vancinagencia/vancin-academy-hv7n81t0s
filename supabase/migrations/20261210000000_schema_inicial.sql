-- Vancin Academy: esquema inicial no Supabase.
-- Equivale às migrations 0001-0004 do PocketBase (pasta pocketbase/), com as
-- regras de acesso reescritas como RLS.
--
-- Papéis (profiles.role):
--   admin       -> acesso total; único que cria/edita conteúdo e gerencia usuários
--   funcionario -> lê todo o conteúdo, inclusive o interno
--   aluno       -> lê só o conteúdo público
--   visitante   -> (sem login) lê só o conteúdo público (a vitrine precisa)
--
-- Conteúdo interno = curso com audience 'funcionarios' ou trilha com slug
-- 'trilha-interna-vancin'.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'aluno', 'funcionario');
create type public.course_category as enum (
  'Onboarding', 'Empreendedorismo', 'Finanças', 'Recursos Humanos', 'Marketing e Vendas', 'Gestão'
);
create type public.course_audience as enum ('todos', 'clientes', 'funcionarios');

-- ---------------------------------------------------------------------------
-- updated automático
-- ---------------------------------------------------------------------------
create function private.touch_updated()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Perfis (substitui a coleção users do PocketBase)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null default '',
  avatar text,
  role public.user_role not null default 'aluno',
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);

-- Papel do usuário logado. security definer para ler profiles sem recursão de RLS;
-- só devolve o papel de quem chama.
create function private.current_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create function private.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(private.current_role() = 'admin', false)
$$;

create function private.is_staff()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(private.current_role() in ('admin', 'funcionario'), false)
$$;

grant usage on schema private to anon, authenticated;
revoke execute on all functions in schema private from public;
grant execute on function private.current_role(), private.is_admin(), private.is_staff()
  to anon, authenticated;

-- Todo usuário novo do Auth ganha um perfil de aluno. O papel nunca vem dos
-- metadados enviados pelo cliente; só um admin (ou a função admin-users) o muda.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Quem não é admin não troca o próprio papel nem o e-mail do perfil.
create function private.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.role is distinct from old.role or new.email is distinct from old.email)
     and current_user in ('anon', 'authenticated')
     and not private.is_admin() then
    raise exception 'Apenas administradores podem alterar papel ou e-mail.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard before update on public.profiles
  for each row execute function private.guard_profile_update();
create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated();

alter table public.profiles enable row level security;

create policy "perfil: ver o próprio ou admin vê todos" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "perfil: editar o próprio ou admin edita todos" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));

-- Nome e avatar de autores de comentários/avaliações, visíveis para todos
-- (o perfil completo, com e-mail e papel, continua restrito).
create function public.get_public_profiles(ids uuid[])
returns table (id uuid, name text, avatar text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.avatar from public.profiles p where p.id = any (ids)
$$;

revoke execute on function public.get_public_profiles(uuid[]) from public;
grant execute on function public.get_public_profiles(uuid[]) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Conteúdo
-- ---------------------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  cover_image text,
  category public.course_category not null,
  instructor text not null,
  instructor_role text,
  is_onboarding boolean not null default false,
  "order" integer not null default 0,
  audience public.course_audience not null default 'todos',
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
create index courses_category_idx on public.courses (category);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course uuid not null references public.courses (id) on delete cascade,
  title text not null,
  description text,
  "order" integer not null default 0,
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
create index modules_course_order_idx on public.modules (course, "order");

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module uuid not null references public.modules (id) on delete cascade,
  course uuid not null references public.courses (id) on delete cascade,
  title text not null,
  description text,
  youtube_url text not null,
  duration_minutes integer,
  "order" integer not null default 0,
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
create index lessons_module_order_idx on public.lessons (module, "order");
create index lessons_course_idx on public.lessons (course);

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  target_audience text,
  icon text,
  is_onboarding boolean not null default false,
  "order" integer not null default 0,
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);

create table public.track_steps (
  id uuid primary key default gen_random_uuid(),
  track uuid not null references public.tracks (id) on delete cascade,
  course uuid not null references public.courses (id) on delete cascade,
  step_number integer not null,
  title text not null,
  description text,
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
create index track_steps_order_idx on public.track_steps (track, step_number);
create index track_steps_course_idx on public.track_steps (course);

-- ---------------------------------------------------------------------------
-- Interação do aluno
-- ---------------------------------------------------------------------------
create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson uuid not null references public.lessons (id) on delete cascade,
  course uuid not null references public.courses (id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  created timestamptz not null default now(),
  updated timestamptz not null default now(),
  unique (user_id, lesson)
);
create index lesson_progress_lesson_idx on public.lesson_progress (lesson);
create index lesson_progress_course_idx on public.lesson_progress (course);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson uuid not null references public.lessons (id) on delete cascade,
  content text not null check (length(trim(content)) > 0),
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
create index comments_lesson_created_idx on public.comments (lesson, created desc);
create index comments_user_idx on public.comments (user_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson uuid not null references public.lessons (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  feedback text,
  created timestamptz not null default now(),
  updated timestamptz not null default now(),
  unique (user_id, lesson)
);
create index reviews_lesson_idx on public.reviews (lesson);

-- updated automático em todas as tabelas
do $$
declare t text;
begin
  foreach t in array array[
    'courses', 'modules', 'lessons', 'tracks', 'track_steps',
    'lesson_progress', 'comments', 'reviews'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function private.touch_updated()',
      t || '_touch', t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS do conteúdo (equivale à migration 0004_access_rules)
-- ---------------------------------------------------------------------------
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.tracks enable row level security;
alter table public.track_steps enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.comments enable row level security;
alter table public.reviews enable row level security;

create policy "cursos: público ou equipe" on public.courses
  for select to anon, authenticated
  using (
    (audience <> 'funcionarios' and slug <> 'trilha-interna-vancin')
    or (select private.is_staff())
  );

-- Módulos e aulas seguem a visibilidade do curso pai (a subconsulta já passa pela RLS de courses).
create policy "módulos: se o curso for visível" on public.modules
  for select to anon, authenticated
  using (exists (select 1 from public.courses c where c.id = course));

create policy "aulas: se o curso for visível" on public.lessons
  for select to anon, authenticated
  using (exists (select 1 from public.courses c where c.id = course));

create policy "trilhas: pública ou equipe" on public.tracks
  for select to anon, authenticated
  using (slug <> 'trilha-interna-vancin' or (select private.is_staff()));

create policy "etapas: se a trilha for visível" on public.track_steps
  for select to anon, authenticated
  using (exists (select 1 from public.tracks t where t.id = track));

-- Escrita de conteúdo: só admin
do $$
declare t text;
begin
  foreach t in array array['courses', 'modules', 'lessons', 'tracks', 'track_steps'] loop
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select private.is_admin()))',
      t || ': admin cria', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',
      t || ': admin edita', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select private.is_admin()))',
      t || ': admin exclui', t);
  end loop;
end;
$$;

-- Progresso: cada um só vê e mexe no seu
create policy "progresso: só o dono" on public.lesson_progress
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Comentários: todos leem; dono cria; dono ou admin edita/exclui
create policy "comentários: leitura pública" on public.comments
  for select to anon, authenticated using (true);
create policy "comentários: dono cria" on public.comments
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "comentários: dono ou admin edita" on public.comments
  for update to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "comentários: dono ou admin exclui" on public.comments
  for delete to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- Avaliações: todos leem; dono cria/edita; dono ou admin exclui
create policy "avaliações: leitura pública" on public.reviews
  for select to anon, authenticated using (true);
create policy "avaliações: dono cria" on public.reviews
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "avaliações: dono edita" on public.reviews
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "avaliações: dono ou admin exclui" on public.reviews
  for delete to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
