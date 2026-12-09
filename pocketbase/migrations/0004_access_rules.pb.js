/// <reference path="../pb_data/types.d.ts" />
/**
 * Migration 0004: Regras de acesso server-side.
 *
 * Objetivo: um aluno logado NÃO consegue, por URL direta ou chamada de API,
 * ler/criar/alterar registros do conteúdo interno (audience = 'funcionarios'
 * ou slug 'trilha-interna-vancin') via coleções courses, modules, lessons,
 * tracks e track_steps. O filtro no cliente continua, mas agora o backend
 * também bloqueia.
 *
 * Regras:
 * - admin: acesso total a tudo.
 * - funcionário: lê tudo; não cria/edita conteúdo (só admin).
 * - aluno: lê apenas conteúdo público; sem escrita.
 * - visitante (sem login): lê apenas conteúdo público (a vitrine precisa).
 */
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('courses')

    const adminOnlyWrite = '@request.auth.id != "" && @request.auth.role = "admin"'
    const staffRead = '@request.auth.id != "" && @request.auth.role != "aluno"'
    const publicRead = 'audience != "funcionarios" && slug != "trilha-interna-vancin"'

    collection.listRule = ''
    collection.viewRule = ''
    collection.createRule = adminOnlyWrite
    collection.updateRule = adminOnlyWrite
    collection.deleteRule = adminOnlyWrite

    // Regra de listagem: visitantes/alunos só veem o público; funcionário/admin veem tudo.
    collection.listRule = `(${publicRead}) || ${staffRead}`
    collection.viewRule = `(${publicRead}) || ${staffRead}`

    app.save(collection)

    // --- MODULES: visível apenas se o curso pai for público OU o usuário for staff ---
    const modules = app.findCollectionByNameOrId('modules')
    modules.createRule = adminOnlyWrite
    modules.updateRule = adminOnlyWrite
    modules.deleteRule = adminOnlyWrite
    const moduleRead = `course.audience != "funcionarios" || ${staffRead}`
    modules.listRule = moduleRead
    modules.viewRule = moduleRead
    app.save(modules)

    // --- LESSONS: mesmo critério de modules (via curso pai) ---
    const lessons = app.findCollectionByNameOrId('lessons')
    lessons.createRule = adminOnlyWrite
    lessons.updateRule = adminOnlyWrite
    lessons.deleteRule = adminOnlyWrite
    const lessonRead = `course.audience != "funcionarios" || ${staffRead}`
    lessons.listRule = lessonRead
    lessons.viewRule = lessonRead
    app.save(lessons)

    // --- TRACKS ---
    const tracks = app.findCollectionByNameOrId('tracks')
    tracks.createRule = adminOnlyWrite
    tracks.updateRule = adminOnlyWrite
    tracks.deleteRule = adminOnlyWrite
    const trackRead = `(slug != "trilha-interna-vancin") || ${staffRead}`
    tracks.listRule = trackRead
    tracks.viewRule = trackRead
    app.save(tracks)

    // --- TRACK_STEPS: visível se a trilha pai for pública OU o usuário for staff ---
    const steps = app.findCollectionByNameOrId('track_steps')
    steps.createRule = adminOnlyWrite
    steps.updateRule = adminOnlyWrite
    steps.deleteRule = adminOnlyWrite
    const stepRead = `track.slug != "trilha-interna-vancin" || ${staffRead}`
    steps.listRule = stepRead
    steps.viewRule = stepRead
    app.save(steps)
  },
  (app) => {
    // Revert: volta tudo para público (estado anterior à migration).
    const names = ['courses', 'modules', 'lessons', 'tracks', 'track_steps']
    names.forEach((n) => {
      const c = app.findCollectionByNameOrId(n)
      c.listRule = ''
      c.viewRule = ''
      c.createRule = null
      c.updateRule = null
      c.deleteRule = null
      app.save(c)
    })
  },
)
