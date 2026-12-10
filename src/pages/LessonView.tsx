import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  CheckCircle2,
  Circle,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  Star,
  MessageSquare,
  Sparkles,
  BookOpen,
  Share2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { VideoPlayer } from '@/components/VideoPlayer'
import { LessonReviews } from '@/components/LessonReviews'
import { LessonComments } from '@/components/LessonComments'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Lesson, Course, Module, Review, Comment, LessonProgress } from '@/types/academy'

export default function LessonViewPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()

  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [course, setCourse] = useState<Course | null>(null)
  const [module, setModule] = useState<Module | null>(null)
  const [allCourseLessons, setAllCourseLessons] = useState<Lesson[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [userReview, setUserReview] = useState<Review | null>(null)
  const [isCompleted, setIsCompleted] = useState<boolean>(false)
  const [togglingProgress, setTogglingProgress] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadLessonData = async (lessonId: string) => {
    try {
      setLoading(true)
      const l = await academyService.getLessonById(lessonId)
      if (!l) {
        setLoading(false)
        return
      }
      setLesson(l)
      document.title = `${l.title} | Vancin Academy`

      // Carregar curso, aulas do curso e comentários/reviews
      const [c, courseLessons, revs, comms] = await Promise.all([
        academyService.getCourseById(l.course),
        academyService.getLessonsByCourse(l.course),
        academyService.getReviewsByLesson(lessonId),
        academyService.getCommentsByLesson(lessonId),
      ])

      setCourse(c)
      setAllCourseLessons(courseLessons)
      setReviews(revs)
      setComments(comms)

      if (user) {
        // Abrir uma aula conta como dia de estudo (sequência de estudos)
        academyService.registerStudyDay().catch(() => {})
        const [uRev, progList] = await Promise.all([
          academyService.getUserLessonReview(user.id, lessonId),
          academyService.getUserProgress(user.id),
        ])
        setUserReview(uRev)
        const currentProg = progList.find((p) => p.lesson === lessonId)
        setIsCompleted(!!currentProg?.completed)
      }
    } catch (err) {
      console.error('Erro ao carregar aula:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (id) {
      loadLessonData(id)
    }
  }, [id, user])

  const handleToggleComplete = async () => {
    if (!user) {
      toast.error('Faça login para salvar seu progresso nas aulas.')
      return
    }
    if (!lesson) return

    setTogglingProgress(true)
    const nextState = !isCompleted
    try {
      await academyService.toggleLessonProgress(user.id, lesson.id, lesson.course, nextState)
      setIsCompleted(nextState)
      if (nextState) {
        academyService.registerStudyDay().catch(() => {})
        // O banco emite o certificado quando a última aula do curso é concluída
        const certs = await academyService.getMyCertificates(user.id)
        const cert = certs.find((c) => c.course === lesson.course)
        const isNew = cert && Date.now() - new Date(cert.issued_at).getTime() < 60_000
        if (isNew) {
          toast.success('Parabéns! Você concluiu o curso e ganhou um certificado.', {
            action: {
              label: 'Ver certificado',
              onClick: () => window.open(`/certificados/${cert.code}`, '_blank'),
            },
            duration: 10000,
          })
        } else {
          toast.success('Aula concluída! Seu progresso foi atualizado.')
        }
      } else {
        toast.info('Aula desmarcada como concluída.')
      }
    } catch {
      toast.error('Erro ao atualizar progresso da aula.')
    } finally {
      setTogglingProgress(false)
    }
  }

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
      toast.success('Link da aula copiado!')
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto py-8">
        <div className="h-6 w-48 bg-muted animate-pulse rounded" />
        <div className="aspect-video w-full bg-muted animate-pulse rounded-2xl" />
      </div>
    )
  }

  if (!lesson) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <h1 className="text-xl font-bold">Aula não encontrada</h1>
        <p className="text-xs text-muted-foreground">
          Esta aula pode ter sido removida ou o identificador é inválido.
        </p>
        <Button asChild variant="outline">
          <Link to="/cursos">Voltar aos Cursos</Link>
        </Button>
      </div>
    )
  }

  // Aulas anterior e próxima
  const currentIndex = allCourseLessons.findIndex((l) => l.id === lesson.id)
  const prevLesson = currentIndex > 0 ? allCourseLessons[currentIndex - 1] : null
  const nextLesson =
    currentIndex >= 0 && currentIndex < allCourseLessons.length - 1
      ? allCourseLessons[currentIndex + 1]
      : null

  return (
    <div className="space-y-8 pb-20 max-w-6xl mx-auto">
      {/* NAVEGAÇÃO DE TOPO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border-b pb-4">
        <div className="flex items-center gap-2 text-muted-foreground truncate">
          <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
            <Link to={course ? `/cursos/${course.slug}` : '/cursos'}>
              <ArrowLeft className="mr-1 h-3.5 w-3.5" />
              {course ? course.title : 'Voltar ao Curso'}
            </Link>
          </Button>
          <span>/</span>
          <span className="font-semibold text-foreground truncate">{lesson.title}</span>
        </div>

        <div className="flex items-center gap-2">
          {/* BOTÃO CONCLUIR AULA */}
          <Button
            type="button"
            variant={isCompleted ? 'default' : 'outline'}
            size="sm"
            disabled={togglingProgress}
            onClick={handleToggleComplete}
            className={`font-semibold text-xs transition-all ${
              isCompleted
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'border-emerald-600/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
            }`}
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="mr-1.5 h-4 w-4" /> Aula Concluída
              </>
            ) : (
              <>
                <Circle className="mr-1.5 h-4 w-4" /> Marcar como Concluída
              </>
            )}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleShare}
            aria-label="Compartilhar aula"
            className="h-8 px-2 text-muted-foreground hover:text-foreground"
          >
            <Share2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* PLAYER DE VÍDEO DO YOUTUBE */}
      <div className="space-y-4">
        <VideoPlayer url={lesson.youtube_url} title={lesson.title} />

        {/* CONTROLES DE NAVEGAÇÃO ANTERIOR / PRÓXIMO */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {prevLesson ? (
            <Button asChild variant="outline" size="sm" className="text-xs font-medium">
              <Link to={`/aulas/${prevLesson.id}`}>
                <ChevronLeft className="mr-1 h-4 w-4" /> Aula Anterior
              </Link>
            </Button>
          ) : (
            <div />
          )}

          {nextLesson && (
            <Button asChild size="sm" className="text-xs font-semibold">
              <Link to={`/aulas/${nextLesson.id}`}>
                Próxima Aula <ChevronRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* DETALHES DA AULA */}
      <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {course && (
                <Badge
                  variant="outline"
                  className="text-[11px] bg-gold-500/10 text-gold-700 dark:text-gold-400 border-gold-500/30"
                >
                  {course.category}
                </Badge>
              )}
              {lesson.duration_minutes && (
                <span className="text-xs text-muted-foreground">
                  Duração: {lesson.duration_minutes} minutos
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground">{lesson.title}</h1>
          </div>
        </div>

        {lesson.description && (
          <div className="text-sm text-muted-foreground leading-relaxed pt-2 border-t whitespace-pre-wrap">
            {lesson.description}
          </div>
        )}
      </div>

      {/* SEÇÃO DUPLA: AVALIAÇÕES E COMENTÁRIOS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* AVALIAÇÃO COM NOTA 1 A 5 E MÉDIA VISÍVEL */}
        <LessonReviews
          lessonId={lesson.id}
          reviews={reviews}
          userReview={userReview}
          onReviewSubmitted={() => loadLessonData(lesson.id)}
        />

        {/* COMENTÁRIOS E DÚVIDAS COM AUTOR E DATA */}
        <LessonComments
          lessonId={lesson.id}
          comments={comments}
          onCommentAdded={() => loadLessonData(lesson.id)}
        />
      </div>
    </div>
  )
}
