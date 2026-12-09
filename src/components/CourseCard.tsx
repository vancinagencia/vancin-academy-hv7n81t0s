import { Link } from 'react-router-dom'
import { PlayCircle, Clock, User, CheckCircle2, ShieldAlert } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Course } from '@/types/academy'

interface CourseCardProps {
  course: Course
  progressPercent?: number
  isCompleted?: boolean
}

const categoryColors: Record<string, string> = {
  Onboarding: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  Empreendedorismo: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  Finanças: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  'Recursos Humanos': 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  'Marketing e Vendas': 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  Gestão: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
}

export function CourseCard({ course, progressPercent, isCompleted }: CourseCardProps) {
  const isInternal = course.audience === 'funcionarios'

  return (
    <Card className="flex flex-col h-full overflow-hidden hover:shadow-md transition-all duration-200 group border-border/80">
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        <img
          src={course.cover_image || 'https://img.usecurling.com/p/800/450?q=education'}
          alt={`Capa do curso ${course.title}`}
          width={800}
          height={450}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5 z-10">
          <Badge
            variant="outline"
            className={`font-semibold backdrop-blur-md bg-background/90 ${
              categoryColors[course.category] || 'bg-primary/10 text-primary'
            }`}
          >
            {course.category}
          </Badge>

          {course.is_onboarding && (
            <Badge className="bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold border-none">
              Onboarding
            </Badge>
          )}

          {isInternal && (
            <Badge className="bg-purple-600 hover:bg-purple-700 text-white font-bold flex items-center gap-1">
              <ShieldAlert className="h-3 w-3" /> Interno Vancin
            </Badge>
          )}
        </div>

        {isCompleted && (
          <div className="absolute bottom-2 right-2 bg-emerald-600 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm font-medium">
            <CheckCircle2 className="h-3 w-3" /> Concluído
          </div>
        )}
      </div>

      <CardHeader className="p-4 pb-2">
        <CardTitle>
          <h3 className="font-bold text-base leading-snug line-clamp-2 group-hover:text-primary transition-colors">
            <Link
              to={`/cursos/${course.slug}`}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              {course.title}
            </Link>
          </h3>
        </CardTitle>
        {course.description && (
          <CardDescription className="line-clamp-2 text-xs text-muted-foreground mt-1">
            {course.description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="p-4 pt-1 flex-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
          <User className="h-3.5 w-3.5 text-muted-foreground/70" />
          <span className="font-medium text-foreground truncate">{course.instructor}</span>
          {course.instructor_role && (
            <span className="text-muted-foreground/80 truncate">({course.instructor_role})</span>
          )}
        </div>

        {typeof progressPercent === 'number' && (
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-[11px] font-medium text-muted-foreground">
              <span>Progresso</span>
              <span>{Math.round(progressPercent)}%</span>
            </div>
            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="p-4 pt-2 border-t bg-muted/20 flex items-center justify-between text-xs">
        <span className="flex items-center gap-1 text-muted-foreground">
          <Clock className="h-3.5 w-3.5" /> Aulas em Vídeo
        </span>
        <Link
          to={`/cursos/${course.slug}`}
          className="font-semibold text-primary flex items-center gap-1 hover:underline"
        >
          <PlayCircle className="h-4 w-4" /> Acessar Curso
        </Link>
      </CardFooter>
    </Card>
  )
}
