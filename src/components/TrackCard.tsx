import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  ShieldCheck,
  Rocket,
  Briefcase,
  BookOpen,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Track, TrackStep, LessonProgress, Lesson } from '@/types/academy'

interface TrackCardProps {
  track: Track
  steps: TrackStep[]
  userProgress?: LessonProgress[]
  allLessons?: Lesson[]
}

export function TrackCard({ track, steps, userProgress = [], allLessons = [] }: TrackCardProps) {
  // Calcular progresso na trilha:
  // Uma etapa é considerada concluída se todas as aulas do curso correspondente foram marcadas como concluídas
  const completedStepsCount = steps.filter((step) => {
    const courseLessons = allLessons.filter((l) => l.course === step.course)
    if (courseLessons.length === 0) return false
    return courseLessons.every((cl) => userProgress.some((p) => p.lesson === cl.id && p.completed))
  }).length

  const totalSteps = steps.length
  const progressPercent = totalSteps > 0 ? (completedStepsCount / totalSteps) * 100 : 0
  const isEmployeeOnly = track.slug === 'trilha-interna-vancin'

  const getIcon = () => {
    if (track.icon === 'Rocket' || track.is_onboarding)
      return <Rocket className="h-5 w-5 text-amber-500" />
    if (track.icon === 'ShieldCheck' || isEmployeeOnly)
      return <ShieldCheck className="h-5 w-5 text-purple-500" />
    return <Briefcase className="h-5 w-5 text-blue-500" />
  }

  return (
    <Card className="flex flex-col h-full border-border/80 hover:shadow-md transition-all">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-muted border">{getIcon()}</div>
            {track.is_onboarding && (
              <Badge className="bg-amber-500 text-amber-950 font-bold border-none">
                Onboarding Essencial
              </Badge>
            )}
            {isEmployeeOnly && (
              <Badge className="bg-purple-600 text-white font-bold">Exclusivo Funcionários</Badge>
            )}
          </div>
          {track.target_audience && (
            <span className="text-[11px] font-medium text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full">
              {track.target_audience}
            </span>
          )}
        </div>

        <CardTitle>
          <h3 className="text-lg font-bold text-foreground">
            <Link to={`/trilhas/${track.slug}`} className="hover:text-primary transition-colors">
              {track.title}
            </Link>
          </h3>
        </CardTitle>
        {track.description && (
          <CardDescription className="text-xs text-muted-foreground line-clamp-2 mt-1">
            {track.description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-4 flex-1">
        {/* Barra de Progresso */}
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-muted-foreground">Progresso nas Etapas:</span>
            <span className="text-primary">
              {completedStepsCount} de {totalSteps} concluídas ({Math.round(progressPercent)}%)
            </span>
          </div>
          <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isEmployeeOnly ? 'bg-purple-600' : 'bg-primary'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Lista resumida das etapas */}
        <div className="space-y-2 pt-2 border-t">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
            Etapas da Trilha:
          </span>
          <div className="space-y-1.5">
            {steps.slice(0, 3).map((step) => {
              const courseLessons = allLessons.filter((l) => l.course === step.course)
              const stepDone =
                courseLessons.length > 0 &&
                courseLessons.every((cl) =>
                  userProgress.some((p) => p.lesson === cl.id && p.completed),
                )

              return (
                <div key={step.id} className="flex items-start gap-2 text-xs py-1">
                  {stepDone ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground/40 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-medium truncate ${stepDone ? 'line-through text-muted-foreground' : 'text-foreground'}`}
                    >
                      {step.step_number}. {step.title}
                    </p>
                    {step.expand?.course && (
                      <span className="text-[10px] text-muted-foreground block truncate">
                        Curso: {step.expand.course.title}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
            {steps.length > 3 && (
              <p className="text-[11px] text-muted-foreground pt-1">
                + mais {steps.length - 3} etapas adicionais
              </p>
            )}
          </div>
        </div>
      </CardContent>

      <div className="p-4 pt-2 border-t bg-muted/20">
        <Button asChild variant="outline" className="w-full text-xs font-semibold justify-between">
          <Link to={`/trilhas/${track.slug}`}>
            <span className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" /> Acessar Trilha Completa
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </Card>
  )
}
