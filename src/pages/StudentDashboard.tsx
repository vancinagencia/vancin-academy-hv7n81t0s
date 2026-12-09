import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  User,
  GraduationCap,
  CheckCircle2,
  Clock,
  PlayCircle,
  BookOpen,
  Award,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { CourseCard } from '@/components/CourseCard'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Course, Lesson, LessonProgress } from '@/types/academy'

export default function StudentDashboardPage() {
  const { user, isFuncionario, isAdmin } = useAuth()
  const [courses, setCourses] = useState<Course[]>([])
  const [allLessons, setAllLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<LessonProgress[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.title = 'Área do Aluno | Vancin Academy'
  }, [])

  useEffect(() => {
    async function load() {
      if (!user) {
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        const [cList, pList] = await Promise.all([
          academyService.getCourses(),
          academyService.getUserProgress(user.id),
        ])

        const visibleCourses = cList.filter((c) => {
          if (c.audience === 'funcionarios') return isFuncionario
          return true
        })
        setCourses(visibleCourses)
        setProgress(pList)

        if (visibleCourses.length > 0) {
          const nested = await Promise.all(
            visibleCourses.map((c) => academyService.getLessonsByCourse(c.id)),
          )
          setAllLessons(nested.flat())
        }
      } catch (err) {
        console.error('Erro ao carregar dados do aluno:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user, isFuncionario])

  if (!user) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <GraduationCap className="h-12 w-12 text-primary mx-auto" />
        <h1 className="text-2xl font-bold">Acesse sua Área do Aluno</h1>
        <p className="text-xs text-muted-foreground">
          Faça login para visualizar suas aulas concluídas, estatísticas de aprendizado e
          certificados de progresso.
        </p>
        <Button asChild>
          <Link to="/">Fazer Login ou Cadastrar</Link>
        </Button>
      </div>
    )
  }

  // Estatísticas do aluno
  const completedProgress = progress.filter((p) => p.completed)
  const totalCompletedLessons = completedProgress.length
  const totalAvailableLessons = allLessons.length
  const overallPercent =
    totalAvailableLessons > 0
      ? Math.round((totalCompletedLessons / totalAvailableLessons) * 100)
      : 0

  // Cursos em andamento vs concluídos
  const inProgressCourses = courses.filter((c) => {
    const cLessons = allLessons.filter((l) => l.course === c.id)
    if (cLessons.length === 0) return false
    const doneCount = cLessons.filter((cl) =>
      progress.some((p) => p.lesson === cl.id && p.completed),
    ).length
    return doneCount > 0 && doneCount < cLessons.length
  })

  const completedCourses = courses.filter((c) => {
    const cLessons = allLessons.filter((l) => l.course === c.id)
    if (cLessons.length === 0) return false
    return cLessons.every((cl) => progress.some((p) => p.lesson === cl.id && p.completed))
  })

  // Últimas aulas concluídas
  const recentCompleted = [...completedProgress]
    .sort(
      (a, b) =>
        new Date(b.completed_at || b.updated).getTime() -
        new Date(a.completed_at || a.updated).getTime(),
    )
    .slice(0, 5)

  return (
    <div className="space-y-10 pb-16">
      {/* CABEÇALHO DO PERFIL */}
      <div className="bg-card border rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 text-ink font-black text-2xl shadow-md">
            {user.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-foreground">{user.name}</h1>
              <Badge
                variant="outline"
                className={`text-[11px] font-bold ${
                  isAdmin
                    ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                    : isFuncionario
                      ? 'bg-purple-500/10 text-purple-600 border-purple-500/20'
                      : 'bg-primary/10 text-primary border-primary/20'
                }`}
              >
                {isAdmin ? 'Administrador Vancin' : isFuncionario ? 'Colaborador Vancin' : 'Aluno'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{user.email}</p>
          </div>
        </div>

        {/* NÚMEROS RESUMO */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="bg-muted/40 p-3 rounded-xl border">
            <span className="block text-xl font-extrabold text-foreground">
              {totalCompletedLessons}
            </span>
            <span className="text-[10px] text-muted-foreground font-semibold uppercase">
              Aulas Concluídas
            </span>
          </div>
          <div className="bg-muted/40 p-3 rounded-xl border">
            <span className="block text-xl font-extrabold text-foreground">
              {completedCourses.length}
            </span>
            <span className="text-[10px] text-muted-foreground font-semibold uppercase">
              Cursos Feitos
            </span>
          </div>
          <div className="bg-muted/40 p-3 rounded-xl border">
            <span className="block text-xl font-extrabold text-gold-600 dark:text-gold-400">
              {overallPercent}%
            </span>
            <span className="text-[10px] text-muted-foreground font-semibold uppercase">
              Progresso Geral
            </span>
          </div>
        </div>
      </div>

      {/* CURSOS EM ANDAMENTO */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" /> Cursos em Andamento (
            {inProgressCourses.length})
          </h2>
          <Button asChild variant="ghost" size="sm" className="text-xs">
            <Link to="/cursos">Explorar Mais Cursos</Link>
          </Button>
        </div>

        {inProgressCourses.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed text-center space-y-2">
            <p className="text-xs text-muted-foreground">Você ainda não iniciou nenhum curso.</p>
            <Button asChild size="sm">
              <Link to="/cursos">Começar um Curso Agora</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {inProgressCourses.map((c) => {
              const cLessons = allLessons.filter((l) => l.course === c.id)
              const doneCount = cLessons.filter((cl) =>
                progress.some((p) => p.lesson === cl.id && p.completed),
              ).length
              const percent = (doneCount / cLessons.length) * 100

              return (
                <CourseCard key={c.id} course={c} progressPercent={percent} isCompleted={false} />
              )
            })}
          </div>
        )}
      </section>

      {/* CURSOS CONCLUÍDOS */}
      {completedCourses.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b pb-3">
            <Award className="h-5 w-5 text-emerald-500" />
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Cursos Concluídos ({completedCourses.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {completedCourses.map((c) => (
              <CourseCard key={c.id} course={c} progressPercent={100} isCompleted={true} />
            ))}
          </div>
        </section>
      )}

      {/* HISTÓRICO RECENTE DE AULAS */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2 border-b pb-3">
          <Clock className="h-5 w-5 text-primary" /> Últimas Aulas Marcadas como Concluídas
        </h2>

        {recentCompleted.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">
            Nenhuma aula marcada como concluída ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {recentCompleted.map((p) => {
              const lessonObj = allLessons.find((l) => l.id === p.lesson)
              const courseObj = courses.find((c) => c.id === p.course)

              return (
                <div
                  key={p.id}
                  className="p-3.5 rounded-xl border bg-card flex items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    <div>
                      <span className="font-bold text-foreground block">
                        {lessonObj ? lessonObj.title : 'Aula Concluída'}
                      </span>
                      {courseObj && (
                        <span className="text-[11px] text-muted-foreground">
                          Curso: {courseObj.title}
                        </span>
                      )}
                    </div>
                  </div>

                  {lessonObj && (
                    <Button asChild size="sm" variant="ghost" className="text-xs h-7">
                      <Link to={`/aulas/${lessonObj.id}`}>Rever Aula</Link>
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
