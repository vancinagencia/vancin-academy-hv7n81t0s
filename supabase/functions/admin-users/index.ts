// Cria ou atualiza contas (funcionários, alunos, admins). Só admins podem chamar.
// Substitui o hook pocketbase/hooks/admin_users.pb.js.
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const ROLES = ['admin', 'aluno', 'funcionario'] as const
type Role = (typeof ROLES)[number]

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { message: 'Método não permitido.' })

  const url = Deno.env.get('SUPABASE_URL')!
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  // Quem está chamando?
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: caller, error: callerError } = await admin.auth.getUser(jwt)
  if (callerError || !caller.user) return json(401, { message: 'Acesso não autenticado.' })

  const { data: callerProfile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', caller.user.id)
    .single()
  if (callerProfile?.role !== 'admin') {
    return json(403, { message: 'Apenas administradores podem gerenciar contas.' })
  }

  let body: { email?: string; name?: string; role?: string; password?: string }
  try {
    body = await req.json()
  } catch {
    return json(400, { message: 'Corpo da requisição inválido.' })
  }

  const email = (body.email ?? '').trim().toLowerCase()
  const name = (body.name ?? '').trim()
  const role = (body.role ?? 'funcionario').trim() as Role
  const password = body.password ?? ''

  if (!email || !name) return json(400, { message: 'Nome e e-mail são obrigatórios.' })
  if (!ROLES.includes(role)) return json(400, { message: 'Papel inválido.' })
  if (password && password.length < 8) {
    return json(400, { message: 'A senha precisa ter pelo menos 8 caracteres.' })
  }

  const { data: existing } = await admin
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle()

  if (existing) {
    if (password) {
      const { error } = await admin.auth.admin.updateUserById(existing.id, { password })
      if (error) return json(400, { message: error.message })
    }
    const { error } = await admin.from('profiles').update({ name, role }).eq('id', existing.id)
    if (error) return json(400, { message: error.message })
    return json(200, { id: existing.id, email, name, role, updated: true })
  }

  if (!password) return json(400, { message: 'Informe uma senha para a nova conta.' })

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  })
  if (createError || !created.user) {
    return json(400, { message: createError?.message ?? 'Não foi possível criar a conta.' })
  }

  // O gatilho handle_new_user cria o perfil como aluno; aqui aplicamos o papel escolhido.
  const { error: roleError } = await admin
    .from('profiles')
    .update({ name, role })
    .eq('id', created.user.id)
  if (roleError) return json(400, { message: roleError.message })

  return json(201, { id: created.user.id, email, name, role, created: true })
})
