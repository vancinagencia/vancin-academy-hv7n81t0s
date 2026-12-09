migrate(
  (app) => {
    const coursesCol = app.findCollectionByNameOrId('courses')

    // 7. Trilhas de Aprendizagem (tracks)
    const tracks = new Collection({
      name: 'tracks',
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
        { name: 'target_audience', type: 'text' },
        { name: 'icon', type: 'text' },
        { name: 'is_onboarding', type: 'bool' },
        { name: 'order', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_tracks_slug ON tracks (slug)'],
    })
    app.save(tracks)

    const tracksCol = app.findCollectionByNameOrId('tracks')

    // 8. Etapas da Trilha (track_steps)
    const trackSteps = new Collection({
      name: 'track_steps',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        {
          name: 'track',
          type: 'relation',
          required: true,
          collectionId: tracksCol.id,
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
        { name: 'step_number', type: 'number', required: true },
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_track_steps_order ON track_steps (track, step_number ASC)'],
    })
    app.save(trackSteps)
  },
  (app) => {
    const tryDelete = (name) => {
      try {
        const col = app.findCollectionByNameOrId(name)
        app.delete(col)
      } catch (_) {}
    }

    tryDelete('track_steps')
    tryDelete('tracks')
  },
)
