import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Flame,
  Compass,
  GraduationCap,
  PlayCircle,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { CourseCard } from '@/components/CourseCard'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import { getYouTubeId } from '@/lib/youtube'
import { BrandCover } from '@/components/brand/BrandCover'
import { BrandMark } from '@/components/brand/BrandMark'
import type { Course, Lesson, LessonProgress, Track } from '@/types/academy'

const heroSlides = [
  {
    title: 'Acelere os resultados da sua empresa',
    description:
      'Conteúdos práticos, especialistas de mercado e trilhas completas para evoluir a gestão, o crescimento e as vendas.',
    cta: 'Continuar aprendendo',
    to: '/cursos',
  },
  {
    title: 'Trilhas guiadas, do básico ao avançado',
    description:
      'Siga uma sequência de cursos organizada por objetivo e avance etapa por etapa, no seu ritmo.',
    cta: 'Explorar trilhas',
    to: '/trilhas',
  },
  {
    title: 'Capacitação interna da equipe Vancin',
    description:
      'Manuais, diretrizes e a trilha de entrada obrigatória para colaboradores, em um ambiente exclusivo.',
    cta: 'Abrir ambiente interno',
    to: '/funcionario',
    funcionariosOnly: true,
  },
]

function formatHours(minutes: number) {
  if (minutes < 60) return `${minutes}min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

export default function IndexPage() {
  const { user, isFuncionario, isAdmin } = useAuth()
  const navigate = useNavigate()

  const [courses, setCourses] = useState<Course[]>([])
  const [tracks, setTracks] = useState<Track[]>([])
  const [allLessons, setAllLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<LessonProgress[]>([])
  const [trackCourseCounts, setTrackCourseCounts] = useState<Record<string, number>>({})
  const [trackMinutes, setTrackMinutes] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [slide, setSlide] = useState(0)
  const [certificateCount, setCertificateCount] = useState(0)
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    document.title = 'Vancin Academy | Capacitação Empresarial'
  }, [])

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        const [cList, tList] = await Promise.all([
          academyService.getCourses(),
          academyService.getTracks(),
        ])

        const visibleCourses = cList.filter((c) => {
          if (c.audience === 'funcionarios') return isFuncionario
          return true
        })
        setCourses(visibleCourses)
        setTracks(tList)

        const [nested, trackStepsNested] = await Promise.all([
          Promise.all(visibleCourses.map((c) => academyService.getLessonsByCourse(c.id))),
          Promise.all(tList.map((t) => academyService.getTrackSteps(t.id))),
        ])
        const lessons = nested.flat()
        setAllLessons(lessons)

        // nº de cursos e duração estimada por trilha (a partir das etapas)
        const counts: Record<string, number> = {}
        const minutes: Record<string, number> = {}
        tList.forEach((t, i) => {
          const steps = trackStepsNested[i] || []
          const courseIds = [...new Set(steps.map((s) => s.course))]
          counts[t.id] = courseIds.length
          minutes[t.id] = courseIds.reduce((acc, cid) => {
            return (
              acc +
              lessons
                .filter((l) => l.course === cid)
                .reduce((sum, l) => sum + (l.duration_minutes || 0), 0)
            )
          }, 0)
        })
        setTrackCourseCounts(counts)
        setTrackMinutes(minutes)

        if (user) {
          const [prog, certs, days] = await Promise.all([
            academyService.getUserProgress(user.id),
            academyService.getMyCertificates(user.id),
            academyService.getStudyStreak(),
          ])
          setProgress(prog)
          setCertificateCount(certs.length)
          setStreak(days)
        } else {
          setProgress([])
          setCertificateCount(0)
          setStreak(0)
        }
      } catch (err) {
        console.error('Erro ao carregar dados da home:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user, isFuncionario])

  // Carrossel do hero (pausa quando o usuário prefere menos movimento)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (media.matches) return
    const timer = setInterval(() => setSlide((s) => (s + 1) % heroSlides.length), 7000)
    return () => clearInterval(timer)
  }, [])

  const slides = useMemo(
    () => heroSlides.filter((s) => !s.funcionariosOnly || isFuncionario),
    [isFuncionario],
  )
  const safeSlide = Math.min(slide, slides.length - 1)

  const completedProgress = progress.filter((p) => p.completed)
  const totalCompleted = completedProgress.length
  const totalLessons = allLessons.length
  const overallPercent = totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0

  // Horas assistidas: duração das aulas concluídas
  const watchedMinutes = completedProgress.reduce((acc, p) => {
    const lesson = allLessons.find((l) => l.id === p.lesson)
    return acc + (lesson?.duration_minutes || 0)
  }, 0)
  const totalMinutes = allLessons.reduce((acc, l) => acc + (l.duration_minutes || 0), 0)

  // Continuar de onde parou: aula em andamento mais recente
  // (progresso existe, não concluído) ou primeira aula não concluída
  // de um curso iniciado.
  const continueLesson = useMemo(() => {
    const completedIds = new Set(completedProgress.map((p) => p.lesson))
    const inProgress = progress
      .filter((p) => !p.completed)
      .sort(
        (a, b) =>
          new Date(b.updated || b.created || 0).getTime() -
          new Date(a.updated || a.created || 0).getTime(),
      )
    // ID da aula candidata: último progresso em aberto ou a próxima aula
    // pendente de um curso já iniciado.
    const candidateId =
      inProgress.find((p) => allLessons.some((l) => l.id === p.lesson))?.lesson ??
      (() => {
        const startedCourse = courses.find((c) => {
          const ls = allLessons.filter((l) => l.course === c.id)
          return ls.some((l) => completedIds.has(l.id))
        })
        if (!startedCourse) return undefined
        return allLessons.find((l) => l.course === startedCourse.id && !completedIds.has(l.id))?.id
      })()
    if (!candidateId) return null
    const lesson = allLessons.find((l) => l.id === candidateId)
    if (!lesson) return null
    const course = courses.find((c) => c.id === lesson.course)
    return { lesson, course }
  }, [progress, allLessons, courses, completedProgress])

  const continueLessonCourseLessons = continueLesson
    ? allLessons.filter((l) => l.course === continueLesson.lesson.course)
    : []
  const continuePercent =
    continueLesson && continueLessonCourseLessons.length > 0
      ? Math.round(
          (continueLessonCourseLessons.filter((l) =>
            progress.some((p) => p.lesson === l.id && p.completed),
          ).length /
            continueLessonCourseLessons.length) *
            100,
        )
      : 0

  // Cursos em andamento (mantidos da home anterior)
  const inProgressCourses = courses.filter((c) => {
    const cLessons = allLessons.filter((l) => l.course === c.id)
    if (cLessons.length === 0) return false
    const done = cLessons.filter((l) =>
      progress.some((p) => p.lesson === l.id && p.completed),
    ).length
    return done > 0 && done < cLessons.length
  })

  const firstPendingByCourse = useMemo(() => {
    const map: Record<string, Lesson | undefined> = {}
    for (const c of inProgressCourses) {
      const cLessons = allLessons.filter((l) => l.course === c.id)
      map[c.id] = cLessons.find((l) => !progress.some((p) => p.lesson === l.id && p.completed))
    }
    return map
  }, [inProgressCourses, allLessons, progress])

  const greeting = user
    ? `Olá, ${user.name.split(' ')[0]}`
    : 'Olá, aluno 👋 Bem-vindo à Vancin Academy'

  return (
    <div className="space-y-10 pb-16">
      {/* SAUDAÇÃO + MÉTRICAS */}
      <section className="grid gap-6 lg:grid-cols-[1.1fr_auto] lg:items-center">
        <div className="space-y-3">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {user ? (
              <>
                Olá, {user.name.split(' ')[0]} <span aria-hidden="true">👋</span>
              </>
            ) : (
              'Bem-vindo à Vancin Academy'
            )}
          </h1>
          <p className="text-3xl sm:text-4xl font-black tracking-tight leading-tight text-foreground max-w-xl">
            Sua jornada empresarial começa aqui.
          </p>
          <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
            Conteúdos práticos, especialistas de mercado e trilhas completas para evoluir a gestão,
            o crescimento e os resultados da sua empresa.
          </p>
        </div>

        {/* CARTÕES DE MÉTRICAS REAIS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Aulas concluídas com anel de progresso */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex items-center gap-3">
            <div
              className="relative h-14 w-14 shrink-0"
              role="img"
              aria-label={`${overallPercent}% da jornada concluída`}
            >
              <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="none"
                  stroke="hsl(var(--muted))"
                  strokeWidth="3.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={`${overallPercent * 0.974} 97.4`}
                  className="motion-safe:transition-all motion-safe:duration-700"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-foreground">
                {overallPercent}%
              </span>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Aulas concluídas</p>
              <p className="text-xl font-black text-foreground leading-tight">
                {totalCompleted}{' '}
                <span className="text-xs font-semibold text-muted-foreground">
                  de {totalLessons}
                </span>
              </p>
            </div>
          </div>

          {/* Horas assistidas */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-1">
              <Clock className="h-3.5 w-3.5 text-gold-600 dark:text-gold-400" /> Horas assistidas
            </div>
            <p className="text-xl font-black text-foreground leading-tight">
              {formatHours(watchedMinutes)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              de {formatHours(totalMinutes)} no catálogo
            </p>
          </div>

          {/* Certificados */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-1">
              <Award className="h-3.5 w-3.5 text-gold-600" /> Certificados
            </div>
            <p className="text-xl font-black text-foreground leading-tight">{certificateCount}</p>
            {user ? (
              <Link
                to="/certificados"
                className="text-[11px] font-semibold text-gold-700 hover:underline"
              >
                {certificateCount > 0 ? 'Ver meus certificados' : 'Conclua um curso para ganhar'}
              </Link>
            ) : (
              <p className="text-[11px] text-muted-foreground">ao concluir cada curso</p>
            )}
            {user ? null : (
              <Button
                asChild
                variant="link"
                size="sm"
                className="h-auto p-0 text-[11px] text-gold-600 dark:text-gold-400"
              >
                <Link to="/cursos">Explorar cursos</Link>
              </Button>
            )}
          </div>
          {!user && (
            <p className="sm:col-span-3 text-[11px] text-muted-foreground text-right">
              Métricas reais aparecem aqui quando você{' '}
              <Link to="/" className="text-gold-600 font-semibold">
                entrar na sua conta
              </Link>
              .
            </p>
          )}
        </div>
      </section>

      {/* HERO ESCURO + PROGRESSO GERAL */}
      <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        {/* Banner carrossel */}
        <div className="relative overflow-hidden rounded-3xl bg-ink text-white shadow-lg min-h-[300px]">
          {slides.map((s, i) => (
            <div
              key={s.title}
              aria-hidden={i !== safeSlide}
              className={`absolute inset-0 flex flex-col justify-center gap-3 p-7 pb-14 sm:p-9 sm:pb-14 [&>*]:shrink-0 bg-[radial-gradient(90%_120%_at_85%_30%,#3a2c0c_0%,#161310_40%,#0a0a0c_75%)] motion-safe:transition-opacity motion-safe:duration-700 ${
                i === safeSlide ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <BrandMark className="pointer-events-none absolute right-[6%] top-1/2 -translate-y-1/2 h-[70%] w-auto opacity-90 drop-shadow-[0_0_40px_rgba(210,169,63,0.45)] hidden sm:block" />
              <span className="relative inline-flex items-center gap-1.5 rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-[11px] font-bold text-gold-300 w-fit">
                <Sparkles className="h-3.5 w-3.5" /> Vancin Academy
              </span>
              <h2 className="relative text-2xl sm:text-3xl font-black tracking-tight max-w-md leading-tight">
                {s.title}
              </h2>
              <p className="relative text-sm text-white/70 max-w-md leading-relaxed">
                {s.description}
              </p>
              <Button
                asChild
                size="lg"
                className="relative w-fit rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-ink font-bold hover:from-gold-300 hover:to-gold-400 border-none mt-1"
              >
                <Link to={s.to} tabIndex={i === safeSlide ? undefined : -1}>
                  {s.cta} <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
          ))}

          {/* Setas e indicadores */}
          <div className="absolute bottom-4 left-7 sm:left-9 z-10 flex items-center gap-3">
            <div className="flex gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setSlide(i)}
                  aria-label={`Ir para banner ${i + 1}`}
                  aria-current={i === safeSlide}
                  className={`h-1.5 rounded-full motion-safe:transition-all ${
                    i === safeSlide ? 'w-6 bg-gold-400' : 'w-1.5 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="absolute bottom-3.5 right-7 sm:right-9 z-10 flex gap-1.5">
            <button
              type="button"
              onClick={() => setSlide((safeSlide - 1 + slides.length) % slides.length)}
              aria-label="Banner anterior"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-white/80 hover:bg-white/10"
            >
              <span aria-hidden="true">‹</span>
            </button>
            <button
              type="button"
              onClick={() => setSlide((safeSlide + 1) % slides.length)}
              aria-label="Próximo banner"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-white/80 hover:bg-white/10"
            >
              <span aria-hidden="true">›</span>
            </button>
            <span className="sr-only" aria-live="polite">
              Banner {safeSlide + 1} de {slides.length}
            </span>
          </div>
        </div>

        {/* PAINEL PROGRESSO GERAL */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold tracking-tight text-foreground flex items-center gap-2">
              <Target className="h-5 w-5 text-gold-600 dark:text-gold-400" /> Seu progresso geral
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {user ? 'Jornada atual' : 'Visitante'}
            </span>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-black text-foreground leading-none">
              {overallPercent}%
            </span>
            <span className="text-xs text-muted-foreground pb-1">da jornada concluída</span>
          </div>
          <Progress value={overallPercent} className="h-2.5 rounded-full" />
          {user && (
            <div className="rounded-xl border border-gold-500/25 bg-gold-50 p-3.5 flex items-center gap-3">
              <Flame
                className={`h-6 w-6 shrink-0 ${streak > 0 ? 'text-orange-500' : 'text-muted-foreground/50'}`}
                aria-hidden="true"
              />
              <div className="text-xs leading-snug">
                <span className="block font-semibold text-muted-foreground">
                  Sequência de estudos
                </span>
                <span className="text-sm font-extrabold text-gold-700">
                  {streak === 0
                    ? 'Estude hoje para começar'
                    : `${streak} ${streak === 1 ? 'dia' : 'dias consecutivos'}`}
                </span>
              </div>
            </div>
          )}
          <div className="mt-auto rounded-xl border border-gold-500/25 bg-gold-500/5 p-3.5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 text-ink">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div className="text-xs leading-snug">
              <span className="block font-bold text-foreground">
                {user
                  ? `${totalCompleted} ${totalCompleted === 1 ? 'aula concluída' : 'aulas concluídas'} até agora`
                  : 'Entre para começar sua jornada'}
              </span>
              <span className="text-muted-foreground">
                {user
                  ? `${inProgressCourses.length} ${inProgressCourses.length === 1 ? 'curso em andamento' : 'cursos em andamento'}`
                  : 'Crie sua conta gratuita e assista à primeira aula'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CONTINUE DE ONDE PAROU */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <PlayCircle className="h-5 w-5 text-gold-600 dark:text-gold-400" /> Continue de onde
            parou
          </h2>
          {user && (
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-xs font-semibold text-gold-700 dark:text-gold-400"
            >
              <Link to="/aluno">
                Ver todos os cursos <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
        </div>

        {loading ? (
          <div className="h-32 rounded-2xl border bg-muted/50 animate-pulse" />
        ) : !continueLesson ? (
          <div className="rounded-2xl border border-dashed p-8 text-center space-y-2">
            <BookOpen className="h-7 w-7 text-muted-foreground mx-auto" />
            <p className="text-sm font-bold text-foreground">Nenhuma aula em andamento</p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {user
                ? 'Quando você começar um curso, a próxima aula aparece aqui para continuar de onde parou.'
                : 'Entre na sua conta e comece um curso para continuar de onde parou depois.'}
            </p>
            <Button
              asChild
              size="sm"
              className="bg-gradient-to-r from-gold-400 to-gold-500 text-ink font-bold border-none hover:from-gold-300 hover:to-gold-400"
            >
              <Link to="/cursos">Explorar cursos</Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* THUMBNAIL DO YOUTUBE */}
            <div className="relative w-full sm:w-56 shrink-0 overflow-hidden rounded-xl aspect-video bg-ink">
              {getYouTubeId(continueLesson.lesson.youtube_url) ? (
                <img
                  src={`https://i.ytimg.com/vi/${getYouTubeId(continueLesson.lesson.youtube_url)}/hqdefault.jpg`}
                  alt={`Thumbnail da aula ${continueLesson.lesson.title}`}
                  width={224}
                  height={126}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <BrandCover kind="Aula" hideIcon />
              )}
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink/80 text-gold-400">
                  <PlayCircle className="h-5 w-5" />
                </span>
              </span>
              {continueLesson.lesson.duration_minutes && (
                <span className="absolute bottom-1.5 right-1.5 rounded-md bg-ink/85 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {continueLesson.lesson.duration_minutes} min
                </span>
              )}
            </div>

            <div className="flex-1 w-full space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">
                {continueLesson.course ? continueLesson.course.title : 'Curso'}
                {continueLesson.course?.instructor ? ` • ${continueLesson.course.instructor}` : ''}
              </p>
              <h3 className="text-lg font-extrabold tracking-tight text-foreground leading-snug">
                {continueLesson.lesson.title}
              </h3>
              <div className="flex items-center gap-3">
                <Progress value={continuePercent} className="h-2 flex-1 rounded-full" />
                <span className="text-xs font-bold text-gold-700 dark:text-gold-400 shrink-0">
                  {continuePercent}% concluído
                </span>
              </div>
            </div>

            <Button
              asChild
              className="w-full sm:w-auto shrink-0 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-ink font-bold border-none hover:from-gold-300 hover:to-gold-400"
            >
              <Link to={`/aulas/${continueLesson.lesson.id}`}>
                Continuar <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        )}
      </section>

      {/* TRILHAS DE APRENDIZAGEM */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <Compass className="h-5 w-5 text-gold-600 dark:text-gold-400" /> Trilhas de aprendizagem
          </h2>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-xs font-semibold text-gold-700 dark:text-gold-400"
          >
            <Link to="/trilhas">
              Ver todas as trilhas <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-2xl border bg-muted/50 animate-pulse" />
            ))}
          </div>
        ) : tracks.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center space-y-2">
            <p className="text-sm font-bold text-foreground">Nenhuma trilha publicada ainda</p>
            <p className="text-xs text-muted-foreground">
              As trilhas guiadas aparecem aqui assim que forem criadas no painel.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {tracks.slice(0, 6).map((t) => (
              <Link
                key={t.id}
                to={`/trilhas/${t.slug}`}
                className="group rounded-2xl border border-border bg-card shadow-sm p-3.5 flex gap-4 items-center hover:border-gold-400/60 hover:shadow-md motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                  <BrandCover
                    kind={t.slug === 'trilha-interna-vancin' ? 'Interno' : 'Trilha'}
                    className="[&>div:last-child]:left-1/2 [&>div:last-child]:-translate-x-1/2"
                    iconClassName="h-6 w-6"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold text-foreground line-clamp-2 leading-snug group-hover:text-gold-700">
                    {t.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 leading-snug mt-0.5">
                    {t.description}
                  </p>
                  <p className="text-[11px] font-semibold text-muted-foreground mt-1.5 flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    {trackCourseCounts[t.id] ?? 0} cursos
                    {trackMinutes[t.id] ? ` • ${formatHours(trackMinutes[t.id])}` : ''}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-gold-600 group-hover:translate-x-0.5 motion-safe:transition-transform" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* CURSOS EM ANDAMENTO (JÁ EXISTIA, NOVO VISUAL) */}
      {inProgressCourses.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight text-foreground flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-gold-600 dark:text-gold-400" /> Cursos em
              andamento
            </h2>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-xs font-semibold text-gold-700 dark:text-gold-400"
            >
              <Link to="/cursos">
                Ver todos os cursos <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {inProgressCourses.map((c) => {
              const cLessons = allLessons.filter((l) => l.course === c.id)
              const done = cLessons.filter((l) =>
                progress.some((p) => p.lesson === l.id && p.completed),
              ).length
              return (
                <CourseCard
                  key={c.id}
                  course={c}
                  progressPercent={cLessons.length ? (done / cLessons.length) * 100 : 0}
                  isCompleted={false}
                />
              )
            })}
          </div>
        </section>
      )}

      {/* CATÁLOGO EM DESTAQUE */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-gold-600 dark:text-gold-400" /> Cursos para você
          </h2>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-xs font-semibold text-gold-700 dark:text-gold-400"
          >
            <Link to="/cursos">
              Explorar catálogo <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
        {loading ? (
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-muted/60 animate-pulse border" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center space-y-2">
            <p className="text-sm font-bold text-foreground">Nenhum curso publicado ainda</p>
            <p className="text-xs text-muted-foreground">
              Os cursos aparecem aqui assim que forem publicados no painel.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {courses.slice(0, 6).map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
            {!user && (
              <div className="rounded-2xl border border-gold-500/30 bg-gradient-to-br from-ink to-ink-soft p-6 text-white flex flex-col justify-center gap-2">
                <Badge className="w-fit bg-gold-500/15 text-gold-300 border border-gold-500/30">
                  Comece agora
                </Badge>
                <p className="text-base font-extrabold leading-snug">
                  Crie sua conta e desbloqueie todo o catálogo
                </p>
                <p className="text-xs text-white/70 leading-relaxed">
                  Aulas gratuitas, trilhas guiadas e progresso salvo na sua conta.
                </p>
                <Button
                  asChild
                  size="sm"
                  className="w-fit mt-1 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-ink font-bold border-none hover:from-gold-300 hover:to-gold-400"
                >
                  <Link to="/cursos">Explorar cursos</Link>
                </Button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* FAIXA CTA FINAL PARA VISITANTES */}
      {!user && (
        <section className="rounded-3xl bg-ink text-white p-8 sm:p-10 text-center space-y-3 shadow-lg">
          <h2 className="text-2xl font-black tracking-tight">
            Pronto para evoluir os resultados da sua empresa?
          </h2>
          <p className="text-sm text-white/70 max-w-lg mx-auto">
            Entre na Vancin Academy, acompanhe seu progresso e continue de onde parou em qualquer
            dispositivo.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button
              size="lg"
              onClick={() => navigate('/')}
              className="rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-ink font-bold border-none hover:from-gold-300 hover:to-gold-400"
            >
              Entrar ou criar conta
            </Button>
          </div>
        </section>
      )}
    </div>
  )
}
