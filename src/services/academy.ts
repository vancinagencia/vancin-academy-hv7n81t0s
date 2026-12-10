import supabase from '@/lib/supabase/client'
import type {
  Course,
  Module,
  Lesson,
  LessonProgress,
  Comment,
  Review,
  Track,
  TrackStep,
  User,
  Certificate,
  CertificateView,
} from '@/types/academy'

// O Supabase devolve erros como objetos simples; as páginas esperam Error com mensagem.
type Result<T> = { data: T | null; error: { message: string } | null }

function unwrap<T>({ data, error }: Result<T>): T {
  if (error) throw new Error(error.message)
  return data as T
}

function orNull<T>({ data, error }: Result<T>): T | null {
  return error ? null : data
}

// No banco a coluna é user_id ("user" é palavra reservada no Postgres); a aplicação usa `user`.
type WithUserId<T> = Omit<T, 'user' | 'expand'> & { user_id: string }

function withUser<T extends { user: string }>(row: WithUserId<T>): T {
  const { user_id, ...rest } = row
  return { ...rest, user: user_id } as unknown as T
}

// Anexa nome/avatar dos autores (perfis completos são restritos por RLS).
async function expandAuthors<T extends { user: string; expand?: { user?: User } }>(
  rows: T[],
): Promise<T[]> {
  const ids = [...new Set(rows.map((r) => r.user))]
  if (ids.length === 0) return rows
  const { data } = await supabase.rpc('get_public_profiles', { ids })
  const byId = new Map(
    ((data as { id: string; name: string; avatar: string | null }[] | null) ?? []).map((p) => [
      p.id,
      p,
    ]),
  )
  return rows.map((r) => {
    const p = byId.get(r.user)
    if (!p) return r
    const user = { id: p.id, name: p.name, avatar: p.avatar ?? undefined } as User
    return { ...r, expand: { ...r.expand, user } }
  })
}

const LESSON_WITH_PARENTS = '*, expand_course:courses(*), expand_module:modules(*)'

type LessonRow = Lesson & { expand_course?: Course | null; expand_module?: Module | null }

function toLesson({ expand_course, expand_module, ...rest }: LessonRow): Lesson {
  return {
    ...rest,
    expand: { course: expand_course ?? undefined, module: expand_module ?? undefined },
  }
}

// Remove campos que não são colunas (id, datas, relações expandidas) antes de gravar.
function clean<T extends object>(data: T): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(data)) {
    if (['id', 'created', 'updated', 'expand', 'modules', 'lessons'].includes(k)) continue
    if (v === undefined) continue
    // Link de vídeo vazio = aula ainda sem vídeo
    out[k] = k === 'youtube_url' && typeof v === 'string' && !v.trim() ? null : v
  }
  return out
}

export const academyService = {
  // --- CURSOS ---
  async getCourses(): Promise<Course[]> {
    return unwrap(
      await supabase.from('courses').select('*').order('order').order('title'),
    ) as Course[]
  },

  async getCourseBySlug(slug: string): Promise<Course | null> {
    return orNull(await supabase.from('courses').select('*').eq('slug', slug).maybeSingle())
  },

  async getCourseById(id: string): Promise<Course | null> {
    return orNull(await supabase.from('courses').select('*').eq('id', id).maybeSingle())
  },

  async createCourse(data: Partial<Course>): Promise<Course> {
    return unwrap(await supabase.from('courses').insert(clean(data)).select().single())
  },

  async updateCourse(id: string, data: Partial<Course>): Promise<Course> {
    return unwrap(await supabase.from('courses').update(clean(data)).eq('id', id).select().single())
  },

  async deleteCourse(id: string): Promise<boolean> {
    unwrap(await supabase.from('courses').delete().eq('id', id))
    return true
  },

  // --- MÓDULOS ---
  async getModulesByCourse(courseId: string): Promise<Module[]> {
    return unwrap(
      await supabase
        .from('modules')
        .select('*')
        .eq('course', courseId)
        .order('order')
        .order('created'),
    ) as Module[]
  },

  async createModule(data: Partial<Module>): Promise<Module> {
    return unwrap(await supabase.from('modules').insert(clean(data)).select().single())
  },

  async updateModule(id: string, data: Partial<Module>): Promise<Module> {
    return unwrap(await supabase.from('modules').update(clean(data)).eq('id', id).select().single())
  },

  async deleteModule(id: string): Promise<boolean> {
    unwrap(await supabase.from('modules').delete().eq('id', id))
    return true
  },

  // --- AULAS ---
  async getLessonsByCourse(courseId: string): Promise<Lesson[]> {
    const rows = unwrap(
      await supabase
        .from('lessons')
        .select(LESSON_WITH_PARENTS)
        .eq('course', courseId)
        .order('order')
        .order('created'),
    ) as LessonRow[]
    return rows.map(toLesson)
  },

  async getLessonsByModule(moduleId: string): Promise<Lesson[]> {
    const rows = unwrap(
      await supabase
        .from('lessons')
        .select(LESSON_WITH_PARENTS)
        .eq('module', moduleId)
        .order('order')
        .order('created'),
    ) as LessonRow[]
    return rows.map(toLesson)
  },

  async getLessonById(id: string): Promise<Lesson | null> {
    const row = orNull(
      await supabase.from('lessons').select(LESSON_WITH_PARENTS).eq('id', id).maybeSingle(),
    ) as LessonRow | null
    return row ? toLesson(row) : null
  },

  async createLesson(data: Partial<Lesson>): Promise<Lesson> {
    return unwrap(await supabase.from('lessons').insert(clean(data)).select().single())
  },

  async updateLesson(id: string, data: Partial<Lesson>): Promise<Lesson> {
    return unwrap(await supabase.from('lessons').update(clean(data)).eq('id', id).select().single())
  },

  async deleteLesson(id: string): Promise<boolean> {
    unwrap(await supabase.from('lessons').delete().eq('id', id))
    return true
  },

  // --- TRILHAS ---
  async getTracks(): Promise<Track[]> {
    return unwrap(
      await supabase.from('tracks').select('*').order('order').order('title'),
    ) as Track[]
  },

  async getTrackBySlug(slug: string): Promise<Track | null> {
    return orNull(await supabase.from('tracks').select('*').eq('slug', slug).maybeSingle())
  },

  async getTrackById(id: string): Promise<Track | null> {
    return orNull(await supabase.from('tracks').select('*').eq('id', id).maybeSingle())
  },

  async getTrackSteps(trackId: string): Promise<TrackStep[]> {
    const rows = unwrap(
      await supabase
        .from('track_steps')
        .select('*, expand_course:courses(*)')
        .eq('track', trackId)
        .order('step_number'),
    ) as (TrackStep & { expand_course?: Course | null })[]
    // Se o curso da etapa não for visível para o usuário, expand.course fica vazio.
    return rows.map(({ expand_course, ...rest }) => ({
      ...rest,
      expand: { course: expand_course ?? undefined },
    }))
  },

  async createTrack(data: Partial<Track>): Promise<Track> {
    return unwrap(await supabase.from('tracks').insert(clean(data)).select().single())
  },

  async updateTrack(id: string, data: Partial<Track>): Promise<Track> {
    return unwrap(await supabase.from('tracks').update(clean(data)).eq('id', id).select().single())
  },

  async deleteTrack(id: string): Promise<boolean> {
    unwrap(await supabase.from('tracks').delete().eq('id', id))
    return true
  },

  async createTrackStep(data: Partial<TrackStep>): Promise<TrackStep> {
    return unwrap(await supabase.from('track_steps').insert(clean(data)).select().single())
  },

  async updateTrackStep(id: string, data: Partial<TrackStep>): Promise<TrackStep> {
    return unwrap(
      await supabase.from('track_steps').update(clean(data)).eq('id', id).select().single(),
    )
  },

  async deleteTrackStep(id: string): Promise<boolean> {
    unwrap(await supabase.from('track_steps').delete().eq('id', id))
    return true
  },

  // --- PROGRESSO DO ALUNO ---
  async getUserProgress(userId: string): Promise<LessonProgress[]> {
    const { data, error } = await supabase
      .from('lesson_progress')
      .select('*, expand_lesson:lessons(*), expand_course:courses(*)')
      .eq('user_id', userId)
      .order('updated', { ascending: false })
    if (error || !data) return []
    type Row = WithUserId<LessonProgress> & {
      expand_lesson?: Lesson | null
      expand_course?: Course | null
    }
    return (data as Row[]).map(({ expand_lesson, expand_course, ...rest }) => ({
      ...withUser<LessonProgress>(rest),
      expand: { lesson: expand_lesson ?? undefined, course: expand_course ?? undefined },
    }))
  },

  async toggleLessonProgress(
    userId: string,
    lessonId: string,
    courseId: string,
    completed: boolean,
  ): Promise<LessonProgress> {
    const row = unwrap(
      await supabase
        .from('lesson_progress')
        .upsert(
          {
            user_id: userId,
            lesson: lessonId,
            course: courseId,
            completed,
            completed_at: completed ? new Date().toISOString() : null,
          },
          { onConflict: 'user_id,lesson' },
        )
        .select()
        .single(),
    ) as WithUserId<LessonProgress>
    return withUser<LessonProgress>(row)
  },

  // --- COMENTÁRIOS ---
  async getCommentsByLesson(lessonId: string): Promise<Comment[]> {
    const rows = unwrap(
      await supabase
        .from('comments')
        .select('*')
        .eq('lesson', lessonId)
        .order('created', { ascending: false }),
    ) as WithUserId<Comment>[]
    return expandAuthors(rows.map((r) => withUser<Comment>(r)))
  },

  async addComment(userId: string, lessonId: string, content: string): Promise<Comment> {
    const row = unwrap(
      await supabase
        .from('comments')
        .insert({ user_id: userId, lesson: lessonId, content })
        .select()
        .single(),
    ) as WithUserId<Comment>
    const [comment] = await expandAuthors([withUser<Comment>(row)])
    return comment
  },

  async deleteComment(id: string): Promise<boolean> {
    unwrap(await supabase.from('comments').delete().eq('id', id))
    return true
  },

  // --- AVALIAÇÕES ---
  async getReviewsByLesson(lessonId: string): Promise<Review[]> {
    const rows = unwrap(
      await supabase
        .from('reviews')
        .select('*')
        .eq('lesson', lessonId)
        .order('created', { ascending: false }),
    ) as WithUserId<Review>[]
    return expandAuthors(rows.map((r) => withUser<Review>(r)))
  },

  async getUserLessonReview(userId: string, lessonId: string): Promise<Review | null> {
    const row = orNull(
      await supabase
        .from('reviews')
        .select('*')
        .eq('user_id', userId)
        .eq('lesson', lessonId)
        .maybeSingle(),
    ) as WithUserId<Review> | null
    return row ? withUser<Review>(row) : null
  },

  async submitReview(
    userId: string,
    lessonId: string,
    rating: number,
    feedback?: string,
  ): Promise<Review> {
    const row = unwrap(
      await supabase
        .from('reviews')
        .upsert(
          { user_id: userId, lesson: lessonId, rating, feedback: feedback || '' },
          { onConflict: 'user_id,lesson' },
        )
        .select()
        .single(),
    ) as WithUserId<Review>
    const [review] = await expandAuthors([withUser<Review>(row)])
    return review
  },

  // --- CERTIFICADOS ---
  // Emitidos automaticamente pelo banco quando todas as aulas do curso são concluídas.
  async getMyCertificates(userId: string): Promise<Certificate[]> {
    const { data, error } = await supabase
      .from('certificates')
      .select('*, expand_course:courses(*)')
      .eq('user_id', userId)
      .order('issued_at', { ascending: false })
    if (error || !data) return []
    type Row = WithUserId<Certificate> & { expand_course?: Course | null }
    return (data as Row[]).map(({ expand_course, ...rest }) => ({
      ...withUser<Certificate>(rest),
      expand: { course: expand_course ?? undefined },
    }))
  },

  async getCertificateByCode(code: string): Promise<CertificateView | null> {
    const { data, error } = await supabase.rpc('get_certificate', { cert_code: code })
    if (error || !data || (data as CertificateView[]).length === 0) return null
    return (data as CertificateView[])[0]
  },

  // --- SEQUÊNCIA DE ESTUDOS ---
  async registerStudyDay(): Promise<void> {
    await supabase.rpc('register_study_day')
  },

  async getStudyStreak(): Promise<number> {
    const { data, error } = await supabase.rpc('get_study_streak')
    return error ? 0 : Number(data) || 0
  },

  // --- GESTÃO DE USUÁRIOS (ADMIN) ---
  async getUsers(): Promise<User[]> {
    return unwrap(
      await supabase.from('profiles').select('*').order('created', { ascending: false }),
    ) as User[]
  },

  async saveEmployeeUser(data: {
    name: string
    email: string
    role: 'funcionario' | 'aluno' | 'admin'
    password?: string
  }) {
    const { data: result, error } = await supabase.functions.invoke('admin-users', { body: data })
    if (error) {
      // Mostra a mensagem da função (ex.: "Informe uma senha para a nova conta.")
      const context = (error as { context?: Response }).context
      const body = context ? await context.json().catch(() => null) : null
      throw new Error(body?.message || error.message)
    }
    return result
  },
}
