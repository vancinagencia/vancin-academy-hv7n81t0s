routerAdd('POST', '/backend/v1/vancin/admin/users', (e) => {
  const authRecord = e.auth
  if (!authRecord) {
    throw new UnauthorizedError('Acesso não autenticado.')
  }

  const role = authRecord.getString('role')
  if (role !== 'admin') {
    throw new ForbiddenError('Apenas administradores podem gerenciar contas de funcionários.')
  }

  const info = e.requestInfo()
  const data = info.body || {}
  const email = (data.email || '').trim().toLowerCase()
  const name = (data.name || '').trim()
  const userRole = (data.role || 'funcionario').trim()
  const password = data.password || 'Vancin@2025'

  if (!email || !name) {
    throw new BadRequestError('Nome e e-mail são obrigatórios.')
  }

  const usersCol = $app.findCollectionByNameOrId('_pb_users_auth_')

  // Verificar se o usuário já existe
  try {
    const existing = $app.findAuthRecordByEmail('_pb_users_auth_', email)
    // Se existir, atualiza nome e role
    existing.set('name', name)
    existing.set('role', userRole)
    if (data.password) {
      existing.setPassword(password)
    }
    $app.save(existing)
    return e.json(200, {
      id: existing.id,
      email: existing.getString('email'),
      name: existing.getString('name'),
      role: existing.getString('role'),
      updated: true,
    })
  } catch (_) {
    // Não existe, cria novo
    const user = new Record(usersCol)
    user.setEmail(email)
    user.setPassword(password)
    user.setVerified(true)
    user.set('name', name)
    user.set('role', userRole)
    $app.save(user)

    return e.json(201, {
      id: user.id,
      email: user.getString('email'),
      name: user.getString('name'),
      role: user.getString('role'),
      created: true,
    })
  }
})
