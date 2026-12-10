export type UserRole = 'admin' | 'aluno' | 'funcionario'

export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  role: UserRole
  created: string
  updated: string
}

export type CourseCategory =
  | 'Onboarding'
  | 'Empreendedorismo'
  | 'Finanças'
  | 'Recursos Humanos'
  | 'Marketing e Vendas'
  | 'Gestão'

export interface Course {
  id: string
  title: string
  slug: string
  description?: string
  cover_image?: string
  category: CourseCategory
  instructor: string
  instructor_role?: string
  is_onboarding?: boolean
  order?: number
  audience?: 'todos' | 'clientes' | 'funcionarios'
  created: string
  updated: string
  // Relações expandidas opcionais
  modules?: Module[]
}

export interface Module {
  id: string
  course: string
  title: string
  description?: string
  order?: number
  created: string
  updated: string
  lessons?: Lesson[]
}

export interface Lesson {
  id: string
  course: string
  module: string
  title: string
  description?: string
  /** Vazio enquanto o vídeo não foi gravado (a aula mostra "vídeo em breve"). */
  youtube_url?: string | null
  duration_minutes?: number
  order?: number
  created: string
  updated: string
  expand?: {
    course?: Course
    module?: Module
  }
}

export interface LessonProgress {
  id: string
  user: string
  lesson: string
  course: string
  completed: boolean
  completed_at?: string
  created: string
  updated: string
  expand?: {
    lesson?: Lesson
    course?: Course
  }
}

export interface Comment {
  id: string
  user: string
  lesson: string
  content: string
  created: string
  updated: string
  expand?: {
    user?: User
  }
}

export interface Review {
  id: string
  user: string
  lesson: string
  rating: number
  feedback?: string
  created: string
  updated: string
  expand?: {
    user?: User
  }
}

export interface Track {
  id: string
  title: string
  slug: string
  description?: string
  target_audience?: string
  icon?: string
  is_onboarding?: boolean
  order?: number
  created: string
  updated: string
  expand?: {
    'track_steps(track)'?: TrackStep[]
  }
}

export interface TrackStep {
  id: string
  track: string
  course: string
  step_number: number
  title: string
  description?: string
  created: string
  updated: string
  expand?: {
    course?: Course
    track?: Track
  }
}

export interface Certificate {
  id: string
  user: string
  course: string
  code: string
  issued_at: string
  expand?: {
    course?: Course
  }
}

/** Dados públicos de um certificado, para a página de conferência. */
export interface CertificateView {
  code: string
  issued_at: string
  student_name: string
  course_title: string
  course_slug: string
  instructor: string
  instructor_role: string | null
  total_minutes: number
}
