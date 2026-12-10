-- Aulas sem vídeo, certificados de conclusão e sequência de estudos.

-- ---------------------------------------------------------------------------
-- Aulas podem existir antes do vídeo ser gravado ("vídeo em breve")
-- ---------------------------------------------------------------------------
alter table public.lessons alter column youtube_url drop not null;

-- ---------------------------------------------------------------------------
-- Certificados: emitidos automaticamente quando o aluno conclui todas as aulas
-- de um curso. O código público permite conferir o certificado por link.
-- ---------------------------------------------------------------------------
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  course uuid not null references public.courses (id) on delete cascade,
  code text not null unique
    default ('VA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  issued_at timestamptz not null default now(),
  unique (user_id, course)
);
create index certificates_course_idx on public.certificates (course);

alter table public.certificates enable row level security;

create policy "certificados: dono ou admin vê" on public.certificates
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
-- Sem insert/update/delete pelo cliente: só o gatilho abaixo emite.

create function private.issue_certificate_if_complete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  total int;
  done int;
begin
  if not new.completed then
    return new;
  end if;

  select count(*) into total from public.lessons where course = new.course;
  select count(*) into done
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson
   where lp.user_id = new.user_id and l.course = new.course and lp.completed;

  if total > 0 and done >= total then
    insert into public.certificates (user_id, course)
    values (new.user_id, new.course)
    on conflict (user_id, course) do nothing;
  end if;
  return new;
end;
$$;

create trigger lesson_progress_certificate
  after insert or update of completed on public.lesson_progress
  for each row execute function private.issue_certificate_if_complete();

-- Conferência pública pelo código (sem expor e-mail nem outros dados).
create function public.get_certificate(cert_code text)
returns table (
  code text,
  issued_at timestamptz,
  student_name text,
  course_title text,
  course_slug text,
  instructor text,
  instructor_role text,
  total_minutes integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.code, c.issued_at, p.name, co.title, co.slug, co.instructor, co.instructor_role,
         coalesce((select sum(l.duration_minutes)::int from public.lessons l where l.course = co.id), 0)
    from public.certificates c
    join public.profiles p on p.id = c.user_id
    join public.courses co on co.id = c.course
   where c.code = upper(trim(cert_code))
$$;

revoke execute on function public.get_certificate(text) from public;
grant execute on function public.get_certificate(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Sequência de estudos: um registro por dia (horário de Brasília) em que o
-- aluno estudou (abriu ou concluiu uma aula).
-- ---------------------------------------------------------------------------
create table public.study_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default (now() at time zone 'America/Sao_Paulo')::date,
  primary key (user_id, day)
);

alter table public.study_days enable row level security;

create policy "dias de estudo: só o dono" on public.study_days
  for select to authenticated
  using (user_id = (select auth.uid()));
-- Gravação só pela função register_study_day, que usa a data do servidor.

create function public.register_study_day()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.study_days (user_id)
  select (select auth.uid())
   where (select auth.uid()) is not null
  on conflict do nothing
$$;

-- Dias consecutivos até hoje (ou até ontem, se ainda não estudou hoje).
create function public.get_study_streak()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'America/Sao_Paulo')::date;
  uid uuid := (select auth.uid());
  cursor_day date;
  streak int := 0;
begin
  if uid is null then
    return 0;
  end if;
  if exists (select 1 from public.study_days where user_id = uid and day = today) then
    cursor_day := today;
  elsif exists (select 1 from public.study_days where user_id = uid and day = today - 1) then
    cursor_day := today - 1;
  else
    return 0;
  end if;
  while exists (select 1 from public.study_days where user_id = uid and day = cursor_day) loop
    streak := streak + 1;
    cursor_day := cursor_day - 1;
  end loop;
  return streak;
end;
$$;

revoke execute on function public.register_study_day(), public.get_study_streak() from public, anon;
grant execute on function public.register_study_day(), public.get_study_streak() to authenticated;

-- ---------------------------------------------------------------------------
-- Conteúdo de exemplo: sem vídeos de terceiros e sem imagens provisórias.
-- (Capa vazia = a aplicação desenha a capa no padrão visual da marca.)
-- ---------------------------------------------------------------------------
update public.lessons set youtube_url = null;
update public.courses set cover_image = null where cover_image like '%usecurling.com%';
