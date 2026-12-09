migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    // 1. Atualizar campo role para permitir: 'admin', 'aluno', 'funcionario'
    const roleField = users.fields.getByName('role')
    if (roleField) {
      roleField.values = ['admin', 'aluno', 'funcionario']
    } else {
      users.fields.add(
        new SelectField({
          name: 'role',
          required: false,
          values: ['admin', 'aluno', 'funcionario'],
          maxSelect: 1,
        }),
      )
    }

    // Regras de users:
    // List/View: admins podem listar todos (necessário para gerenciar funcionários); alunos/funcionários vêem seu próprio perfil
    // Update: usuários atualizam a si mesmos (sem alterar role); admins podem atualizar qualquer usuário (ex: trocar role de funcionário)
    users.listRule =
      "@request.auth.id != '' && (id = @request.auth.id || @request.auth.role = 'admin')"
    users.viewRule =
      "@request.auth.id != '' && (id = @request.auth.id || @request.auth.role = 'admin')"
    users.createRule = '' // Cadastro público permitido
    users.updateRule =
      "@request.auth.id != '' && ((id = @request.auth.id && @request.body.role:changed = false) || @request.auth.role = 'admin')"
    users.deleteRule =
      "@request.auth.id != '' && (id = @request.auth.id || @request.auth.role = 'admin')"
    app.save(users)

    // 2. Atualizar coleções com campo target_audience ou role especial se necessário
    const coursesCol = app.findCollectionByNameOrId('courses')
    if (!coursesCol.fields.getByName('audience')) {
      coursesCol.fields.add(
        new SelectField({
          name: 'audience',
          required: false,
          values: ['todos', 'clientes', 'funcionarios'],
          maxSelect: 1,
        }),
      )
      app.save(coursesCol)
    }

    // 3. SEEDING DE USUÁRIOS
    // Admin: lucasvancin@hotmail.com (conforme instrução Skip Cloud)
    try {
      app.findAuthRecordByEmail('_pb_users_auth_', 'lucasvancin@hotmail.com')
    } catch (_) {
      const adminUser = new Record(users)
      adminUser.setEmail('lucasvancin@hotmail.com')
      adminUser.setPassword('Skip@Pass')
      adminUser.setVerified(true)
      adminUser.set('name', 'Lucas Vancin (Admin)')
      adminUser.set('role', 'admin')
      app.save(adminUser)
    }

    // Funcionário de exemplo: funcionario@vancin.com.br
    try {
      app.findAuthRecordByEmail('_pb_users_auth_', 'funcionario@vancin.com.br')
    } catch (_) {
      const funcUser = new Record(users)
      funcUser.setEmail('funcionario@vancin.com.br')
      funcUser.setPassword('Skip@Pass')
      funcUser.setVerified(true)
      funcUser.set('name', 'Marina Costa')
      funcUser.set('role', 'funcionario')
      app.save(funcUser)
    }

    // Aluno de exemplo: aluno@cliente.com.br
    try {
      app.findAuthRecordByEmail('_pb_users_auth_', 'aluno@cliente.com.br')
    } catch (_) {
      const studentUser = new Record(users)
      studentUser.setEmail('aluno@cliente.com.br')
      studentUser.setPassword('Skip@Pass')
      studentUser.setVerified(true)
      studentUser.set('name', 'Carlos Eduardo')
      studentUser.set('role', 'aluno')
      app.save(studentUser)
    }

    // 4. SEEDING DE CURSOS, MÓDULOS, AULAS E TRILHAS
    const modulesCol = app.findCollectionByNameOrId('modules')
    const lessonsCol = app.findCollectionByNameOrId('lessons')
    const tracksCol = app.findCollectionByNameOrId('tracks')
    const trackStepsCol = app.findCollectionByNameOrId('track_steps')

    // Função auxiliar para criar ou recuperar curso
    const getOrCreateCourse = (data) => {
      try {
        return app.findFirstRecordByData('courses', 'slug', data.slug)
      } catch (_) {
        const c = new Record(coursesCol)
        c.set('title', data.title)
        c.set('slug', data.slug)
        c.set('description', data.description)
        c.set('cover_image', data.cover_image)
        c.set('category', data.category)
        c.set('instructor', data.instructor)
        c.set('instructor_role', data.instructor_role)
        c.set('is_onboarding', !!data.is_onboarding)
        c.set('order', data.order || 1)
        c.set('audience', data.audience || 'todos')
        app.save(c)
        return c
      }
    }

    // Curso 1: Onboarding do Cliente Vancin
    const c1 = getOrCreateCourse({
      title: 'Onboarding de Clientes: Comece Aqui',
      slug: 'onboarding-de-clientes',
      description:
        'Guia completo de boas-vindas para clientes do Ecossistema Vancin: canais de comunicação, uso do portal, prazos e fluxo de aprovação de materiais.',
      cover_image: 'https://img.usecurling.com/p/800/450?q=workspace',
      category: 'Onboarding',
      instructor: 'Equipe Vancin',
      instructor_role: 'Customer Success & Estratégia',
      is_onboarding: true,
      order: 1,
      audience: 'clientes',
    })

    // Curso 2: Dominando o Portal do Cliente Vancin
    const c2 = getOrCreateCourse({
      title: 'Como Usar o Portal do Cliente e Aprovações',
      slug: 'portal-do-cliente-aprovacoes',
      description:
        'Aprenda passo a passo a solicitar demandas, aprovar posts, revisar criativos e acompanhar relatórios de desempenho na plataforma Vancin.',
      cover_image: 'https://img.usecurling.com/p/800/450?q=dashboard',
      category: 'Onboarding',
      instructor: 'Pedro Almeida',
      instructor_role: 'Gerente de Operações Vancin',
      is_onboarding: true,
      order: 2,
      audience: 'clientes',
    })

    // Curso 3: Produção de Stories de Alta Conversão
    const c3 = getOrCreateCourse({
      title: 'Como Produzir Stories que Engajam e Vendem',
      slug: 'stories-que-engajam-e-vendem',
      description:
        'Estratégias práticas, roteiros dinâmicos e técnicas com celular para criar stories diários autênticos que transformam seguidores em clientes.',
      cover_image: 'https://img.usecurling.com/p/800/450?q=smartphone',
      category: 'Marketing e Vendas',
      instructor: 'Larissa Moura',
      instructor_role: 'Head de Social Media Vancin',
      is_onboarding: false,
      order: 3,
      audience: 'todos',
    })

    // Curso 4: Criação de Conteúdo para Feed e Posicionamento
    const c4 = getOrCreateCourse({
      title: 'Conteúdos para Feed: Estrutura, Design e Copywriting',
      slug: 'conteudos-feed-posicionamento',
      description:
        'Como planejar carrosséis educativos, posts de autoridade e conteúdos de bastidores que consolidam a marca da sua empresa.',
      cover_image: 'https://img.usecurling.com/p/800/450?q=creative',
      category: 'Marketing e Vendas',
      instructor: 'Lucas Vancin',
      instructor_role: 'Fundador & Diretor de Criação',
      is_onboarding: false,
      order: 4,
      audience: 'todos',
    })

    // Curso 5: Convidado Especial - Gestão Financeira para PMEs
    const c5 = getOrCreateCourse({
      title: 'Gestão Financeira e Fluxo de Caixa para Negócios',
      slug: 'gestao-financeira-fluxo-caixa',
      description:
        'Convidado especialista: como organizar DRE, precificação de serviços e produtos e manter reserva de liquidez saudável para crescer.',
      cover_image: 'https://img.usecurling.com/p/800/450?q=finance',
      category: 'Finanças',
      instructor: 'Rodrigo Santoro (Convidado)',
      instructor_role: 'CFO & Consultor Financeiro Empresarial',
      is_onboarding: false,
      order: 5,
      audience: 'todos',
    })

    // Curso 6: Convidado Especial - Liderança e Recrutamento (RH)
    const c6 = getOrCreateCourse({
      title: 'Contratação e Cultura Organizacional de Sucesso',
      slug: 'contratacao-cultura-organizacional',
      description:
        'Convidada especialista: como atrair talentos alinhados à cultura da empresa, conduzir entrevistas e reter profissionais-chave.',
      cover_image: 'https://img.usecurling.com/p/800/450?q=meeting',
      category: 'Recursos Humanos',
      instructor: 'Beatriz Lins (Convidada)',
      instructor_role: 'Especialista em Gente & Gestão',
      is_onboarding: false,
      order: 6,
      audience: 'todos',
    })

    // Curso 7: Convidado Especial - Máquina de Vendas B2B e Negociação
    const c7 = getOrCreateCourse({
      title: 'Construindo uma Máquina de Vendas e Negociação',
      slug: 'maquina-vendas-negociacao',
      description:
        'Convidado especialista: funil de prospecção, qualificação de leads, técnicas de fechamento e processos comerciais replicáveis.',
      cover_image: 'https://img.usecurling.com/p/800/450?q=handshake',
      category: 'Marketing e Vendas',
      instructor: 'Felipe Fontana (Convidado)',
      instructor_role: 'Mentor de Vendas & Empreendedor',
      is_onboarding: false,
      order: 7,
      audience: 'todos',
    })

    // Curso 8: EXCLUSIVO FUNCIONÁRIOS VANCIN - Trilha Interna de Capacitação
    const c8 = getOrCreateCourse({
      title: 'Capacitação Interna Vancin: Métodos, Cultura e Padrão de Entrega',
      slug: 'capacitacao-interna-vancin',
      description:
        'Curso exclusivo para membros da equipe Vancin: padrões de atendimento, playbook de design, processos internos e métricas de satisfação do cliente.',
      cover_image: 'https://img.usecurling.com/p/800/450?q=teamwork',
      category: 'Gestão',
      instructor: 'Diretoria Vancin',
      instructor_role: 'Liderança e Operações Internas',
      is_onboarding: false,
      order: 8,
      audience: 'funcionarios',
    })

    // Módulos e Aulas auxiliares
    const createModule = (course, title, desc, order) => {
      try {
        const records = app.findRecordsByFilter(
          'modules',
          `course = '${course.id}' && title = '${title.replace(/'/g, "\\'")}'`,
          '',
          1,
          0,
        )
        if (records.length > 0) return records[0]
      } catch (_) {}
      const m = new Record(modulesCol)
      m.set('course', course.id)
      m.set('title', title)
      m.set('description', desc)
      m.set('order', order)
      app.save(m)
      return m
    }

    const createLesson = (course, mod, title, desc, url, duration, order) => {
      try {
        const records = app.findRecordsByFilter(
          'lessons',
          `module = '${mod.id}' && title = '${title.replace(/'/g, "\\'")}'`,
          '',
          1,
          0,
        )
        if (records.length > 0) return records[0]
      } catch (_) {}
      const l = new Record(lessonsCol)
      l.set('course', course.id)
      l.set('module', mod.id)
      l.set('title', title)
      l.set('description', desc)
      l.set('youtube_url', url)
      l.set('duration_minutes', duration)
      l.set('order', order)
      app.save(l)
      return l
    }

    // Módulos e aulas para Curso 1 (Onboarding)
    const m1_1 = createModule(
      c1,
      'Módulo 1: Primeiros Passos no Ecossistema',
      'Visão geral da parceria e canais de contato.',
      1,
    )
    const l1_1 = createLesson(
      c1,
      m1_1,
      'Boas-vindas à Vancin: Como Funciona Nossa Parceria',
      'Conheça o propósito, a equipe multidisciplinar e como vamos impulsionar sua marca juntos.',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      12,
      1,
    )
    const l1_2 = createLesson(
      c1,
      m1_1,
      'Canais Oficiais e Prazos de Atendimento',
      'Regras de comunicação, horários de expediente e alinhamento de expectativas de produção.',
      'https://www.youtube.com/watch?v=jNQXAC9IVRw',
      15,
      2,
    )

    const m1_2 = createModule(
      c1,
      'Módulo 2: O Cronograma Estratégico',
      'Planejamento de campanhas e entregas mensais.',
      2,
    )
    const l1_3 = createLesson(
      c1,
      m1_2,
      'Como Funciona o Calendário Mensal de Publicações',
      'Entenda como recebemos os insumos da sua empresa e transformamos em campanhas de impacto.',
      'https://www.youtube.com/watch?v=9bZkp7q19f0',
      18,
      1,
    )

    // Módulos e aulas para Curso 2 (Portal do Cliente)
    const m2_1 = createModule(c2, 'Módulo 1: Navegação e Demandas', 'Passo a passo no portal.', 1)
    const l2_1 = createLesson(
      c2,
      m2_1,
      'Tour pelo Portal do Cliente Vancin',
      'Visão geral das telas, chamados e painel de controle.',
      'https://www.youtube.com/watch?v=kJQP7kiw5Fk',
      10,
      1,
    )
    const l2_2 = createLesson(
      c2,
      m2_1,
      'Aprovando Posts e Solicitando Ajustes de Forma Eficiente',
      'Como enviar feedbacks precisos para agilizar revisões e evitar retrabalho.',
      'https://www.youtube.com/watch?v=fJ9rUzIMcZQ',
      14,
      2,
    )

    // Módulos e aulas para Curso 3 (Stories)
    const m3_1 = createModule(
      c3,
      'Módulo 1: Roteiros que Conectam',
      'Estruturas narrativas para stories do dia a dia.',
      1,
    )
    const l3_1 = createLesson(
      c3,
      m3_1,
      'A Estrutura do Gancho ao CTA nos Stories',
      'Como prender a atenção logo no primeiro segundo e conduzir o seguidor ao direct ou link.',
      'https://www.youtube.com/watch?v=2Vv-BfVoq4g',
      16,
      1,
    )
    const l3_2 = createLesson(
      c3,
      m3_1,
      'Técnicas de Gravação com Smartphone',
      'Iluminação natural, enquadramento e captação de áudio limpo sem equipamentos caros.',
      'https://www.youtube.com/watch?v=OPf0YbXqDm0',
      20,
      2,
    )

    // Módulos e aulas para Curso 4 (Feed)
    const m4_1 = createModule(
      c4,
      'Módulo 1: Autoridade e Conversão',
      'Como planejar publicações marcantes.',
      1,
    )
    const l4_1 = createLesson(
      c4,
      m4_1,
      'Carrosséis Infinitos e Conteúdos Salváveis',
      'Metodologia para criar posts que geram compartilhamentos e geram autoridade imediata.',
      'https://www.youtube.com/watch?v=L_LUpnjgPso',
      22,
      1,
    )

    // Módulos e aulas para Curso 5 (Finanças)
    const m5_1 = createModule(
      c5,
      'Módulo 1: Saúde Financeira Empresarial',
      'Fundamentos práticos para gestores.',
      1,
    )
    const l5_1 = createLesson(
      c5,
      m5_1,
      'Separando Contas Pessoais e da Empresa',
      'O erro mais comum dos empreendedores e como instituir pró-labore correto.',
      'https://www.youtube.com/watch?v=CevxZvSJLk8',
      19,
      1,
    )
    const l5_2 = createLesson(
      c5,
      m5_1,
      'Como Calcular Margem de Contribuição Real',
      'Entenda custos diretos, indiretos e o ponto de equilíbrio de cada serviço ou produto.',
      'https://www.youtube.com/watch?v=RgKAFK5djSk',
      25,
      2,
    )

    // Módulos e aulas para Curso 6 (RH)
    const m6_1 = createModule(
      c6,
      'Módulo 1: Contratação Estratégica',
      'Processo seletivo eficaz.',
      1,
    )
    const l6_1 = createLesson(
      c6,
      m6_1,
      'Como Montar uma Descrição de Vaga Atraente',
      'Divulgação nas redes e filtros para selecionar candidatos com fit cultural.',
      'https://www.youtube.com/watch?v=uelHwf8o7_U',
      18,
      1,
    )

    // Módulos e aulas para Curso 7 (Vendas)
    const m7_1 = createModule(
      c7,
      'Módulo 1: O Funil Comercial Moderno',
      'Da prospecção ao fechamento.',
      1,
    )
    const l7_1 = createLesson(
      c7,
      m7_1,
      'Script de Vendas e Quebra de Objeções Clássicas',
      'Como responder quando o cliente diz "está caro" ou "preciso pensar".',
      'https://www.youtube.com/watch?v=hT_nvWreIhg',
      24,
      1,
    )

    // Módulos e aulas para Curso 8 (EXCLUSIVO FUNCIONÁRIOS)
    const m8_1 = createModule(
      c8,
      'Módulo 1: Cultura & DNA Vancin',
      'Nossa missão, valores e visão de encantamento ao cliente.',
      1,
    )
    const l8_1 = createLesson(
      c8,
      m8_1,
      'Cultura Vancin: Nosso Jeito de Atender e Criar',
      'Visão interna sobre o padrão de excelência esperado de cada membro da agência.',
      'https://www.youtube.com/watch?v=JGwWNGJdvx8',
      30,
      1,
    )
    const l8_2 = createLesson(
      c8,
      m8_1,
      'Playbook Operacional: Do Briefing ao Entregável',
      'Como documentar projetos no ClickUp/Trello, organizar arquivos no Drive e alinhar com líderes.',
      'https://www.youtube.com/watch?v=YQHsXMglC9A',
      28,
      2,
    )

    const m8_2 = createModule(
      c8,
      'Módulo 2: Qualidade e Relacionamento com Clientes',
      'Gerenciando crises e antecipando necessidades.',
      2,
    )
    const l8_3 = createLesson(
      c8,
      m8_2,
      'Comunicação Empática e Resolução Ágil de Problemas',
      'Diretrizes internas para conversas com clientes exigentes e manutenção da confiança mútua.',
      'https://www.youtube.com/watch?v=3JZ_D3ELwOQ',
      22,
      1,
    )

    // 5. SEEDING DE TRILHAS (tracks)
    const getOrCreateTrack = (data) => {
      try {
        return app.findFirstRecordByData('tracks', 'slug', data.slug)
      } catch (_) {
        const t = new Record(tracksCol)
        t.set('title', data.title)
        t.set('slug', data.slug)
        t.set('description', data.description)
        t.set('target_audience', data.target_audience)
        t.set('icon', data.icon)
        t.set('is_onboarding', !!data.is_onboarding)
        t.set('order', data.order || 1)
        app.save(t)
        return t
      }
    }

    const createTrackStep = (track, course, stepNumber, title, desc) => {
      try {
        const records = app.findRecordsByFilter(
          'track_steps',
          `track = '${track.id}' && step_number = ${stepNumber}`,
          '',
          1,
          0,
        )
        if (records.length > 0) return records[0]
      } catch (_) {}
      const s = new Record(trackStepsCol)
      s.set('track', track.id)
      s.set('course', course.id)
      s.set('step_number', stepNumber)
      s.set('title', title)
      s.set('description', desc)
      app.save(s)
      return s
    }

    // Trilha 1: Onboarding Oficial de Clientes Vancin
    const t1 = getOrCreateTrack({
      title: 'Trilha Oficial de Onboarding de Clientes',
      slug: 'trilha-onboarding-clientes',
      description:
        'Etapas fundamentais para que você e sua equipe comecem a parceria com a Vancin tirando o máximo de resultado desde a primeira semana.',
      target_audience: 'Novos clientes e equipes parceiras',
      icon: 'Rocket',
      is_onboarding: true,
      order: 1,
    })
    createTrackStep(
      t1,
      c1,
      1,
      'Etapa 1: Boas-vindas e Canais',
      'Entenda nossa dinâmica de trabalho, prazos e canais oficiais.',
    )
    createTrackStep(
      t1,
      c2,
      2,
      'Etapa 2: Portal do Cliente',
      'Aprenda a aprovar materiais e acompanhar suas campanhas sem atritos.',
    )
    createTrackStep(
      t1,
      c3,
      3,
      'Etapa 3: Produção de Conteúdo em Conjunto',
      'Dicas práticas de stories para acelerar sua geração de demanda.',
    )

    // Trilha 2: Trilha do Crescimento Empresarial (Empreendedores Convidados)
    const t2 = getOrCreateTrack({
      title: 'Trilha de Gestão e Escala Empresarial',
      slug: 'trilha-gestao-escala',
      description:
        'Capacitação multidisciplinar com empreendedores convidados cobrindo finanças, pessoas e vendas de alta performance.',
      target_audience: 'Empresários, diretores e gestores',
      icon: 'Briefcase',
      is_onboarding: false,
      order: 2,
    })
    createTrackStep(
      t2,
      c5,
      1,
      'Etapa 1: Finanças & Margem',
      'Construa um fluxo de caixa previsível e sustentável.',
    )
    createTrackStep(
      t2,
      c6,
      2,
      'Etapa 2: Pessoas & Cultura',
      'Atraia talentos certos e engaje sua equipe.',
    )
    createTrackStep(
      t2,
      c7,
      3,
      'Etapa 3: Máquina Comercial',
      'Organize o processo de vendas e aumente sua taxa de conversão.',
    )

    // Trilha 3: EXCLUSIVA INTERNA - Trilha Interna de Capacitação Vancin
    const t3 = getOrCreateTrack({
      title: 'Trilha de Formação Interna Vancin (Exclusivo Equipe)',
      slug: 'trilha-interna-vancin',
      description:
        'Ambiente de onboarding e capacitação contínua para novos e atuais colaboradores do Ecossistema Vancin: processos, ferramentas e cultura.',
      target_audience: 'Apenas colaboradores Vancin',
      icon: 'ShieldCheck',
      is_onboarding: false,
      order: 3,
    })
    createTrackStep(
      t3,
      c8,
      1,
      'Etapa 1: Cultura & DNA Vancin',
      'Visão geral do padrão Vancin e alinhamento metodológico.',
    )
    createTrackStep(
      t3,
      c2,
      2,
      'Etapa 2: Entendendo a Visão do Cliente',
      'Como o cliente interage com nossas ferramentas e o que ele espera de cada entrega.',
    )
    createTrackStep(
      t3,
      c4,
      3,
      'Etapa 3: Padrões de Criação e Design',
      'Diretrizes criativas para manter a consistência estética da agência.',
    )

    // 6. SEEDING DE ALGUNS COMENTÁRIOS E AVALIAÇÕES DE EXEMPLO PARA PROVAR A MÉDIA
    const commentsCol = app.findCollectionByNameOrId('comments')
    const reviewsCol = app.findCollectionByNameOrId('reviews')

    let adminUserRecord, studentUserRecord, funcUserRecord
    try {
      adminUserRecord = app.findAuthRecordByEmail('_pb_users_auth_', 'lucasvancin@hotmail.com')
    } catch (_) {}
    try {
      studentUserRecord = app.findAuthRecordByEmail('_pb_users_auth_', 'aluno@cliente.com.br')
    } catch (_) {}
    try {
      funcUserRecord = app.findAuthRecordByEmail('_pb_users_auth_', 'funcionario@vancin.com.br')
    } catch (_) {}

    if (studentUserRecord) {
      // Comentário na aula 1
      try {
        const com1 = new Record(commentsCol)
        com1.set('user', studentUserRecord.id)
        com1.set('lesson', l1_1.id)
        com1.set(
          'content',
          'Aula excelente! Ficou muito claro como enviar os pedidos e organizar nossa equipe para as reuniões mensais de alinhamento.',
        )
        app.save(com1)
      } catch (_) {}

      // Avaliação na aula 1 (nota 5)
      try {
        const rev1 = new Record(reviewsCol)
        rev1.set('user', studentUserRecord.id)
        rev1.set('lesson', l1_1.id)
        rev1.set('rating', 5)
        rev1.set(
          'feedback',
          'Conteúdo muito didático e objetivo. Já compartilhei com meu time comercial.',
        )
        app.save(rev1)
      } catch (_) {}
    }

    if (funcUserRecord) {
      // Avaliação na aula 1 (nota 5)
      try {
        const rev2 = new Record(reviewsCol)
        rev2.set('user', funcUserRecord.id)
        rev2.set('lesson', l1_1.id)
        rev2.set('rating', 5)
        rev2.set('feedback', 'Ótima aula introdutória para novos clientes.')
        app.save(rev2)
      } catch (_) {}
    }
  },
  (app) => {
    // Rollback opcional
  },
)
