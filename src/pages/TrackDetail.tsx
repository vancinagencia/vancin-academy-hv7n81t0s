import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Compass,
  ArrowLeft,
  CheckCircle2,
  Circle,
  PlayCircle,
  BookOpen,
  ShieldCheck,
  Rocket,
  Briefcase,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Track, TrackStep, Lesson, LessonProgress } from '@/types/academy'

export default function TrackDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const { user, isFuncionario } = useAuth()

  const [track, setTrack] = useState<Track | null>(null)
  const [steps, setSteps] = useState<TrackStep[]>([])
  const [allLessons, setAllLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<LessonProgress[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      if (!slug) return
      try {
        setLoading(true)
        const t = await academyService.getTrackBySlug(slug)
        if (!t) {
          setLoading(false)
          return
        }

        // Se for a trilha de funcionários e o usuário não for funcionário, bloqueia visualização
        if (t.slug === 'trilha-interna-vancin' && !isFuncionario) {
          setLoading(false)
          return
        }

        setTrack(t)
        document.title = `${t.title} | Vancin Academy`

        const [stList, courses] = await Promise.all([
          academyService.getTrackSteps(t.id),
          academyService.getCourses(),
        ])
        setSteps(stList)

        const nestedLessons = await Promise.all(
          courses.map((c) => academyService.getLessonsByCourse(c.id)),
        )
        setAllLessons(nestedLessons.flat())

        if (user) {
          const userProg = await academyService.getUserProgress(user.id)
          setProgress(userProg)
        }
      } catch (err) {
        console.error('Erro ao carregar detalhes da trilha:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [slug, user, isFuncionario])

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto py-8">
        <div className="h-6 w-32 bg-muted animate-pulse rounded" />
        <div className="h-32 w-full bg-muted animate-pulse rounded-2xl" />
      </div>
    )
  }

  if (!track || (track.slug === 'trilha-interna-vancin' && !isFuncionario)) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <h1 className="text-xl font-bold">Trilha não encontrada ou acesso restrito</h1>
        <p className="text-xs text-muted-foreground">
          Esta trilha pode pertencer ao ambiente exclusivo de funcionários da Vancin ou não existir.
        </p>
        <Button asChild variant="outline">
          <Link to="/trilhas">Ver Trilhas Disponíveis</Link>
        </Button>
      </div>
    )
  }

  const completedStepsCount = steps.filter((step) => {
    const courseLessons = allLessons.filter((l) => l.course === step.course)
    if (courseLessons.length === 0) return false
    return courseLessons.every((cl) => progress.some((p) => p.lesson === cl.id && p.completed))
  }).length

  const progressPercent = steps.length > 0 ? (completedStepsCount / steps.length) * 100 : 0

  return (
    <div className="space-y-8 pb-16 max-w-4xl mx-auto">
      {/* VOLTAR */}
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          <Link to="/trilhas">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Voltar às Trilhas
          </Link>
        </Button>
      </div>

      {/* CABEÇALHO */}
      <div className="bg-card border rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {track.is_onboarding && (
            <Badge className="bg-amber-500 text-amber-950 font-bold border-none">
              Onboarding de Clientes
            </Badge>
          )}
          {track.slug === 'trilha-interna-vancin' && (
            <Badge className="bg-purple-600 text-white font-bold flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Exclusivo Equipe Vancin
            </Badge>
          )}
          {track.target_audience && (
            <span className="text-xs text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full">
              Público: {track.target_audience}
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
          {track.title}
        </h1>

        {track.description && (
          <p className="text-sm text-muted-foreground leading-relaxed">{track.description}</p>
        )}

        {/* PROGRESSO */}
        <div className="pt-2 space-y-1.5">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-muted-foreground">Progresso Global na Trilha:</span>
            <span className="text-primary">
              {completedStepsCount} de {steps.length} etapas concluídas (
              {Math.round(progressPercent)}%)
            </span>
          </div>
          <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* ETAPAS DA TRILHA */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold tracking-tight text-foreground">Etapas Estruturadas</h2>

        <div className="space-y-4">
          {steps.map((step) => {
            const courseLessons = allLessons.filter((l) => l.course === step.course)
            const stepDone =
              courseLessons.length > 0 &&
              courseLessons.every((cl) => progress.some((p) => p.lesson === cl.id && p.completed))
            const completedCount = courseLessons.filter((cl) =>
              progress.some((p) => p.lesson === cl.id && p.completed),
            ).length

            return (
              <Card
                key={step.id}
                className={`border transition-all ${
                  stepDone ? 'bg-muted/10 border-emerald-500/30' : 'bg-card'
                }`}
              >
                <CardHeader className="p-5 pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {stepDone ? (
                          <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                        ) : (
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground border">
                            {step.step_number}
                          </div>
                        )}
                      </div>
                      <div>
                        <CardTitle className="text-base font-bold text-foreground">
                          {step.title}
                        </CardTitle>
                        {step.description && (
                          <CardDescription className="text-xs text-muted-foreground mt-1">
                            {step.description}
                          </CardDescription>
                        )}
                      </div>
                    </div>

                    {step.expand?.course && (
                      <Button
                        asChild
                        size="sm"
                        variant={stepDone ? 'outline' : 'default'}
                        className="text-xs font-semibold shrink-0"
                      >
                        <Link to={`/cursos/${step.expand.course.slug}`}>
                          <PlayCircle className="mr-1.5 h-3.5 w-3.5" />
                          {stepDone ? 'Rever Curso' : 'Acessar Etapa'}
                        </Link>
                      </Button>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="p-5 pt-0">
                  {step.expand?.course && (
                    <div className="mt-2 p-3 rounded-xl bg-muted/30 border text-xs flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-primary" />
                        <span>
                          Curso vinculado:{' '}
                          <strong className="text-foreground">{step.expand.course.title}</strong>
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {completedCount} de {courseLessons.length} aulas concluídas
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
