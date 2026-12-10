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
import { BrandCover } from '@/components/brand/BrandCover'
import type { Course } from '@/types/academy'

interface CourseCardProps {
  course: Course
  progressPercent?: number
  isCompleted?: boolean
}

export function CourseCard({ course, progressPercent, isCompleted }: CourseCardProps) {
  const isInternal = course.audience === 'funcionarios'

  return (
    <Card className="flex flex-col h-full overflow-hidden hover:shadow-md transition-all duration-200 group border-border/80">
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        <BrandCover
          kind={isInternal ? 'Interno' : course.category}
          image={course.cover_image}
          alt={`Capa do curso ${course.title}`}
          className="group-hover:scale-105 transition-transform duration-300"
          iconClassName="h-8 w-8"
        />

        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5 z-10">
          <Badge
            variant="outline"
            className="font-semibold backdrop-blur-md bg-black/55 text-gold-200 border-gold-400/30"
          >
            {course.category}
          </Badge>

          {course.is_onboarding && course.category !== 'Onboarding' && (
            <Badge className="bg-gold-400 hover:bg-gold-400 text-ink font-bold border-none">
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
          <Clock className="h-3.5 w-3.5" /> Aulas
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
