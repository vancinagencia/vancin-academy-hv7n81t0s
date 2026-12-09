migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    // Adicionar campo role se não existir
    if (!users.fields.getByName('role')) {
      users.fields.add(
        new SelectField({
          name: 'role',
          required: false,
          values: ['admin', 'aluno'],
          maxSelect: 1,
        }),
      )
    }

    // Atualizar regras de update para evitar auto-promoção de role
    users.updateRule = 'id = @request.auth.id && @request.body.role:changed = false'
    app.save(users)

    // 1. Cursos (courses)
    const courses = new Collection({
      name: 'courses',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'slug', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'cover_image', type: 'text' },
        {
          name: 'category',
          type: 'select',
          required: true,
          values: [
            'Onboarding',
            'Empreendedorismo',
            'Finanças',
            'Recursos Humanos',
            'Marketing e Vendas',
            'Gestão',
          ],
          maxSelect: 1,
        },
        { name: 'instructor', type: 'text', required: true },
        { name: 'instructor_role', type: 'text' },
        { name: 'is_onboarding', type: 'bool' },
        { name: 'order', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_courses_slug ON courses (slug)',
        'CREATE INDEX idx_courses_category ON courses (category)',
      ],
    })
    app.save(courses)

    const coursesCol = app.findCollectionByNameOrId('courses')

    // 2. Módulos (modules)
    const modules = new Collection({
      name: 'modules',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        {
          name: 'course',
          type: 'relation',
          required: true,
          collectionId: coursesCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'order', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_modules_course_order ON modules (course, order ASC)'],
    })
    app.save(modules)

    const modulesCol = app.findCollectionByNameOrId('modules')

    // 3. Aulas (lessons)
    const lessons = new Collection({
      name: 'lessons',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        {
          name: 'module',
          type: 'relation',
          required: true,
          collectionId: modulesCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'course',
          type: 'relation',
          required: true,
          collectionId: coursesCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'youtube_url', type: 'text', required: true },
        { name: 'duration_minutes', type: 'number' },
        { name: 'order', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_lessons_module_order ON lessons (module, order ASC)',
        'CREATE INDEX idx_lessons_course ON lessons (course)',
      ],
    })
    app.save(lessons)

    const lessonsCol = app.findCollectionByNameOrId('lessons')

    // 4. Progresso do Aluno (lesson_progress)
    const progress = new Collection({
      name: 'lesson_progress',
      type: 'base',
      listRule: "@request.auth.id != '' && user = @request.auth.id",
      viewRule: "@request.auth.id != '' && user = @request.auth.id",
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user = @request.auth.id",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'lesson',
          type: 'relation',
          required: true,
          collectionId: lessonsCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'course',
          type: 'relation',
          required: true,
          collectionId: coursesCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'completed', type: 'bool' },
        { name: 'completed_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_progress_user_lesson ON lesson_progress (user, lesson)'],
    })
    app.save(progress)

    // 5. Comentários (comments)
    const comments = new Collection({
      name: 'comments',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule:
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
      deleteRule:
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'lesson',
          type: 'relation',
          required: true,
          collectionId: lessonsCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'content', type: 'text', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_comments_lesson_created ON comments (lesson, created DESC)'],
    })
    app.save(comments)

    // 6. Avaliações (reviews)
    const reviews = new Collection({
      name: 'reviews',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule:
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'lesson',
          type: 'relation',
          required: true,
          collectionId: lessonsCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'rating', type: 'number', required: true, min: 1, max: 5 },
        { name: 'feedback', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_reviews_user_lesson ON reviews (user, lesson)'],
    })
    app.save(reviews)
  },
  (app) => {
    const tryDelete = (name) => {
      try {
        const col = app.findCollectionByNameOrId(name)
        app.delete(col)
      } catch (_) {}
    }

    tryDelete('reviews')
    tryDelete('comments')
    tryDelete('lesson_progress')
    tryDelete('lessons')
    tryDelete('modules')
    tryDelete('courses')
  },
)
