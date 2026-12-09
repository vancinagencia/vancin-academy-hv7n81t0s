import pb from '@/lib/pocketbase/client'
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
} from '@/types/academy'

export const academyService = {
  // --- CURSOS ---
  async getCourses(filter?: string): Promise<Course[]> {
    return await pb.collection('courses').getFullList<Course>({
      filter: filter || '',
      sort: 'order,title',
    })
  },

  async getCourseBySlug(slug: string): Promise<Course | null> {
    try {
      return await pb.collection('courses').getFirstListItem<Course>(`slug = "${slug}"`)
    } catch {
      return null
    }
  },

  async getCourseById(id: string): Promise<Course | null> {
    try {
      return await pb.collection('courses').getOne<Course>(id)
    } catch {
      return null
    }
  },

  async createCourse(data: Partial<Course>): Promise<Course> {
    return await pb.collection('courses').create<Course>(data)
  },

  async updateCourse(id: string, data: Partial<Course>): Promise<Course> {
    return await pb.collection('courses').update<Course>(id, data)
  },

  async deleteCourse(id: string): Promise<boolean> {
    return await pb.collection('courses').delete(id)
  },

  // --- MÓDULOS ---
  async getModulesByCourse(courseId: string): Promise<Module[]> {
    return await pb.collection('modules').getFullList<Module>({
      filter: `course = "${courseId}"`,
      sort: 'order,created',
    })
  },

  async createModule(data: Partial<Module>): Promise<Module> {
    return await pb.collection('modules').create<Module>(data)
  },

  async updateModule(id: string, data: Partial<Module>): Promise<Module> {
    return await pb.collection('modules').update<Module>(id, data)
  },

  async deleteModule(id: string): Promise<boolean> {
    return await pb.collection('modules').delete(id)
  },

  // --- AULAS ---
  async getLessonsByCourse(courseId: string): Promise<Lesson[]> {
    return await pb.collection('lessons').getFullList<Lesson>({
      filter: `course = "${courseId}"`,
      sort: 'order,created',
      expand: 'module,course',
    })
  },

  async getLessonsByModule(moduleId: string): Promise<Lesson[]> {
    return await pb.collection('lessons').getFullList<Lesson>({
      filter: `module = "${moduleId}"`,
      sort: 'order,created',
      expand: 'module,course',
    })
  },

  async getLessonById(id: string): Promise<Lesson | null> {
    try {
      return await pb.collection('lessons').getOne<Lesson>(id, {
        expand: 'course,module',
      })
    } catch {
      return null
    }
  },

  async createLesson(data: Partial<Lesson>): Promise<Lesson> {
    return await pb.collection('lessons').create<Lesson>(data)
  },

  async updateLesson(id: string, data: Partial<Lesson>): Promise<Lesson> {
    return await pb.collection('lessons').update<Lesson>(id, data)
  },

  async deleteLesson(id: string): Promise<boolean> {
    return await pb.collection('lessons').delete(id)
  },

  // --- TRILHAS ---
  async getTracks(): Promise<Track[]> {
    return await pb.collection('tracks').getFullList<Track>({
      sort: 'order,title',
    })
  },

  async getTrackBySlug(slug: string): Promise<Track | null> {
    try {
      return await pb.collection('tracks').getFirstListItem<Track>(`slug = "${slug}"`)
    } catch {
      return null
    }
  },

  async getTrackById(id: string): Promise<Track | null> {
    try {
      return await pb.collection('tracks').getOne<Track>(id)
    } catch {
      return null
    }
  },

  async getTrackSteps(trackId: string): Promise<TrackStep[]> {
    return await pb.collection('track_steps').getFullList<TrackStep>({
      filter: `track = "${trackId}"`,
      sort: 'step_number',
      expand: 'course',
    })
  },

  async createTrack(data: Partial<Track>): Promise<Track> {
    return await pb.collection('tracks').create<Track>(data)
  },

  async updateTrack(id: string, data: Partial<Track>): Promise<Track> {
    return await pb.collection('tracks').update<Track>(id, data)
  },

  async deleteTrack(id: string): Promise<boolean> {
    return await pb.collection('tracks').delete(id)
  },

  async createTrackStep(data: Partial<TrackStep>): Promise<TrackStep> {
    return await pb.collection('track_steps').create<TrackStep>(data)
  },

  async updateTrackStep(id: string, data: Partial<TrackStep>): Promise<TrackStep> {
    return await pb.collection('track_steps').update<TrackStep>(id, data)
  },

  async deleteTrackStep(id: string): Promise<boolean> {
    return await pb.collection('track_steps').delete(id)
  },

  // --- PROGRESSO DO ALUNO ---
  async getUserProgress(userId: string): Promise<LessonProgress[]> {
    try {
      return await pb.collection('lesson_progress').getFullList<LessonProgress>({
        filter: `user = "${userId}"`,
        sort: '-updated',
        expand: 'lesson,course',
      })
    } catch {
      return []
    }
  },

  async toggleLessonProgress(
    userId: string,
    lessonId: string,
    courseId: string,
    completed: boolean,
  ): Promise<LessonProgress> {
    try {
      const existing = await pb
        .collection('lesson_progress')
        .getFirstListItem<LessonProgress>(`user = "${userId}" && lesson = "${lessonId}"`)
      return await pb.collection('lesson_progress').update<LessonProgress>(existing.id, {
        completed,
        completed_at: completed ? new Date().toISOString() : null,
      })
    } catch {
      return await pb.collection('lesson_progress').create<LessonProgress>({
        user: userId,
        lesson: lessonId,
        course: courseId,
        completed,
        completed_at: completed ? new Date().toISOString() : null,
      })
    }
  },

  // --- COMENTÁRIOS ---
  async getCommentsByLesson(lessonId: string): Promise<Comment[]> {
    return await pb.collection('comments').getFullList<Comment>({
      filter: `lesson = "${lessonId}"`,
      sort: '-created',
      expand: 'user',
    })
  },

  async addComment(userId: string, lessonId: string, content: string): Promise<Comment> {
    return await pb.collection('comments').create<Comment>(
      {
        user: userId,
        lesson: lessonId,
        content,
      },
      {
        expand: 'user',
      },
    )
  },

  async deleteComment(id: string): Promise<boolean> {
    return await pb.collection('comments').delete(id)
  },

  // --- AVALIAÇÕES ---
  async getReviewsByLesson(lessonId: string): Promise<Review[]> {
    return await pb.collection('reviews').getFullList<Review>({
      filter: `lesson = "${lessonId}"`,
      sort: '-created',
      expand: 'user',
    })
  },

  async getUserLessonReview(userId: string, lessonId: string): Promise<Review | null> {
    try {
      return await pb
        .collection('reviews')
        .getFirstListItem<Review>(`user = "${userId}" && lesson = "${lessonId}"`)
    } catch {
      return null
    }
  },

  async submitReview(
    userId: string,
    lessonId: string,
    rating: number,
    feedback?: string,
  ): Promise<Review> {
    try {
      const existing = await pb
        .collection('reviews')
        .getFirstListItem<Review>(`user = "${userId}" && lesson = "${lessonId}"`)
      return await pb.collection('reviews').update<Review>(
        existing.id,
        {
          rating,
          feedback: feedback || '',
        },
        {
          expand: 'user',
        },
      )
    } catch {
      return await pb.collection('reviews').create<Review>(
        {
          user: userId,
          lesson: lessonId,
          rating,
          feedback: feedback || '',
        },
        {
          expand: 'user',
        },
      )
    }
  },

  // --- GESTÃO DE USUÁRIOS (ADMIN) ---
  async getUsers(): Promise<User[]> {
    return await pb.collection('users').getFullList<User>({
      sort: '-created',
    })
  },

  async saveEmployeeUser(data: {
    name: string
    email: string
    role: 'funcionario' | 'aluno' | 'admin'
    password?: string
  }) {
    return await pb.send('/backend/v1/vancin/admin/users', {
      method: 'POST',
      body: data,
    })
  },
}
