import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  BookOpen,
  User,
  Clock,
  PlayCircle,
  CheckCircle2,
  ArrowLeft,
  GraduationCap,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandCover } from '@/components/brand/BrandCover'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Course, Module, Lesson, LessonProgress } from '@/types/academy'

export default function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const { user } = useAuth()

  const [course, setCourse] = useState<Course | null>(null)
  const [modules, setModules] = useState<Module[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<LessonProgress[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      if (!slug) return
      try {
        setLoading(true)
        const c = await academyService.getCourseBySlug(slug)
        if (!c) {
          setLoading(false)
          return
        }
        setCourse(c)
        document.title = `${c.title} | Vancin Academy`

        const [mList, lList] = await Promise.all([
          academyService.getModulesByCourse(c.id),
          academyService.getLessonsByCourse(c.id),
        ])
        setModules(mList)
        setLessons(lList)

        if (user) {
          const userProg = await academyService.getUserProgress(user.id)
          setProgress(userProg.filter((p) => p.course === c.id))
        }
      } catch (err) {
        console.error('Erro ao carregar detalhes do curso:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [slug, user])

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto py-8">
        <div className="h-8 w-40 bg-muted/60 animate-pulse rounded" />
        <div className="h-48 w-full bg-muted/60 animate-pulse rounded-2xl" />
        <div className="h-64 w-full bg-muted/60 animate-pulse rounded-2xl" />
      </div>
    )
  }

  if (!course) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16 space-y-4">
        <h1 className="text-2xl font-bold">Curso não encontrado</h1>
        <p className="text-sm text-muted-foreground">
          O curso que você procura não existe ou foi arquivado.
        </p>
        <Button asChild variant="outline">
          <Link to="/cursos">Voltar aos Cursos</Link>
        </Button>
      </div>
    )
  }

  // Estatísticas
  const totalLessons = lessons.length
  const completedLessons = lessons.filter((l) =>
    progress.some((p) => p.lesson === l.id && p.completed),
  ).length
  const progressPercent = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0

  // Primeira aula para botão "Iniciar"
  const firstLesson = lessons[0]

  return (
    <div className="space-y-10 pb-16 max-w-5xl mx-auto">
      {/* BOTÃO VOLTAR */}
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          <Link to="/cursos">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Voltar ao Catálogo de Cursos
          </Link>
        </Button>
      </div>

      {/* CABEÇALHO DO CURSO */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start bg-card border rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="md:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="font-semibold bg-gold-500/10 text-gold-700 dark:text-gold-400 border-gold-500/30"
            >
              {course.category}
            </Badge>
            {course.is_onboarding && (
              <Badge className="bg-amber-500 text-amber-950 font-bold border-none">
                Trilha Onboarding
              </Badge>
            )}
            {course.audience === 'funcionarios' && (
              <Badge className="bg-purple-600 text-white font-bold">Exclusivo Funcionários</Badge>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground leading-tight">
            {course.title}
          </h1>

          {course.description && (
            <p className="text-sm text-muted-foreground leading-relaxed">{course.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-2 border-t">
            <div className="flex items-center gap-1.5">
              <User className="h-4 w-4 text-foreground/70" />
              <span>
                Instrutor: <strong className="text-foreground">{course.instructor}</strong>{' '}
                {course.instructor_role && `(${course.instructor_role})`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-foreground/70" />
              <span>{modules.length} Módulos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-foreground/70" />
              <span>{totalLessons} Aulas</span>
            </div>
          </div>
        </div>

        {/* CARD LATERAL / CTA */}
        <div className="bg-muted/40 rounded-2xl p-5 border space-y-4">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-muted">
            <BrandCover
              kind={course.audience === 'funcionarios' ? 'Interno' : course.category}
              image={course.cover_image}
              alt={`Capa de ${course.title}`}
              label={course.category}
              iconClassName="h-9 w-9"
            />
          </div>

          {user && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted-foreground">Seu Progresso:</span>
                <span className="text-gold-700 dark:text-gold-400">
                  {completedLessons} / {totalLessons} aulas ({Math.round(progressPercent)}%)
                </span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-gold-400 to-gold-600 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {firstLesson ? (
            <Button asChild className="w-full font-bold shadow-md" size="lg">
              <Link to={`/aulas/${firstLesson.id}`}>
                <PlayCircle className="mr-2 h-5 w-5" />
                {progressPercent > 0 && progressPercent < 100
                  ? 'Continuar Assistindo'
                  : progressPercent === 100
                    ? 'Rever Aulas do Curso'
                    : 'Começar Primeira Aula'}
              </Link>
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground text-center">
              Nenhuma aula cadastrada ainda.
            </p>
          )}
        </div>
      </div>

      {/* MÓDULOS E AULAS */}
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" /> Conteúdo Programático do Curso
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Acesse qualquer uma das aulas abaixo para assistir ao vídeo do YouTube, avaliar e
            comentar.
          </p>
        </div>

        {modules.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground text-sm">
              Nenhum módulo estruturado neste curso ainda.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {modules.map((mod, modIdx) => {
              const modLessons = lessons.filter((l) => l.module === mod.id)

              return (
                <Card key={mod.id} className="border-border/80 overflow-hidden">
                  <CardHeader className="bg-muted/30 p-4 border-b">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          Módulo {modIdx + 1}
                        </span>
                        <CardTitle className="text-base font-bold text-foreground">
                          {mod.title}
                        </CardTitle>
                      </div>
                      <span className="text-xs text-muted-foreground bg-background px-2.5 py-1 rounded-full border">
                        {modLessons.length} {modLessons.length === 1 ? 'aula' : 'aulas'}
                      </span>
                    </div>
                    {mod.description && (
                      <p className="text-xs text-muted-foreground mt-1">{mod.description}</p>
                    )}
                  </CardHeader>

                  <CardContent className="p-0 divide-y">
                    {modLessons.length === 0 ? (
                      <p className="p-4 text-xs text-muted-foreground italic">
                        Sem aulas cadastradas neste módulo.
                      </p>
                    ) : (
                      modLessons.map((l, lIdx) => {
                        const isDone = progress.some((p) => p.lesson === l.id && p.completed)

                        return (
                          <div
                            key={l.id}
                            className="flex items-center justify-between p-4 hover:bg-muted/20 transition-colors"
                          >
                            <div className="flex items-start gap-3">
                              {isDone ? (
                                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                              ) : (
                                <PlayCircle className="h-5 w-5 text-muted-foreground/60 shrink-0 mt-0.5" />
                              )}
                              <div>
                                <Link
                                  to={`/aulas/${l.id}`}
                                  className="text-sm font-semibold hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm block"
                                >
                                  {modIdx + 1}.{lIdx + 1} - {l.title}
                                </Link>
                                {l.description && (
                                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                                    {l.description}
                                  </p>
                                )}
                                {l.duration_minutes && (
                                  <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1">
                                    <Clock className="h-3 w-3" /> {l.duration_minutes} min
                                  </span>
                                )}
                              </div>
                            </div>

                            <Button
                              asChild
                              size="sm"
                              variant={isDone ? 'outline' : 'default'}
                              className="text-xs font-semibold shrink-0"
                            >
                              <Link to={`/aulas/${l.id}`}>
                                {isDone ? 'Rever' : 'Assistir Aula'}
                              </Link>
                            </Button>
                          </div>
                        )
                      })
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
