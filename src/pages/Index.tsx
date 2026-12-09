import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Compass,
  GraduationCap,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  PlayCircle,
  Users,
  ShieldCheck,
  TrendingUp,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CourseCard } from '@/components/CourseCard'
import { TrackCard } from '@/components/TrackCard'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Course, Track, TrackStep, LessonProgress, Lesson } from '@/types/academy'

export default function IndexPage() {
  const { user, isFuncionario } = useAuth()
  const [courses, setCourses] = useState<Course[]>([])
  const [tracks, setTracks] = useState<Track[]>([])
  const [trackSteps, setTrackSteps] = useState<Record<string, TrackStep[]>>({})
  const [allLessons, setAllLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<LessonProgress[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.title = 'Vancin Academy | Educação e Onboarding de Clientes'
  }, [])

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        const [cList, tList] = await Promise.all([
          academyService.getCourses(),
          academyService.getTracks(),
        ])

        // Filtrar cursos: se não for funcionário, não mostra os cursos exclusivos de funcionários no feed geral
        const visibleCourses = cList.filter((c) => {
          if (c.audience === 'funcionarios') {
            return isFuncionario
          }
          return true
        })
        setCourses(visibleCourses)

        // Trilhas visíveis: aluno não vê a trilha interna da Vancin
        const visibleTracks = tList.filter((t) => {
          if (t.slug === 'trilha-interna-vancin') {
            return isFuncionario
          }
          return true
        })
        setTracks(visibleTracks)

        // Carregar steps de cada trilha
        const stepsMap: Record<string, TrackStep[]> = {}
        await Promise.all(
          visibleTracks.map(async (t) => {
            const steps = await academyService.getTrackSteps(t.id)
            stepsMap[t.id] = steps
          }),
        )
        setTrackSteps(stepsMap)

        // Carregar aulas e progresso do usuário logado
        if (visibleCourses.length > 0) {
          const lessonsNested = await Promise.all(
            visibleCourses.map((c) => academyService.getLessonsByCourse(c.id)),
          )
          setAllLessons(lessonsNested.flat())
        }

        if (user) {
          const userProg = await academyService.getUserProgress(user.id)
          setProgress(userProg)
        }
      } catch (err) {
        console.error('Erro ao carregar dados da Academy:', err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [user, isFuncionario])

  // Cursos filtrados pela busca
  const filteredCourses = courses.filter((c) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      c.title.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.instructor.toLowerCase().includes(q) ||
      (c.description && c.description.toLowerCase().includes(q))
    )
  })

  // Cursos em destaque / onboarding
  const onboardingCourses = courses.filter((c) => c.is_onboarding)
  const guestCourses = courses.filter((c) => !c.is_onboarding && c.audience !== 'funcionarios')

  // Progresso do usuário em porcentagem por curso
  const getCourseProgress = (courseId: string) => {
    const courseLessons = allLessons.filter((l) => l.course === courseId)
    if (courseLessons.length === 0) return 0
    const completed = courseLessons.filter((l) =>
      progress.some((p) => p.lesson === l.id && p.completed),
    ).length
    return (completed / courseLessons.length) * 100
  }

  const isCourseCompleted = (courseId: string) => {
    const courseLessons = allLessons.filter((l) => l.course === courseId)
    if (courseLessons.length === 0) return false
    return courseLessons.every((l) => progress.some((p) => p.lesson === l.id && p.completed))
  }

  return (
    <div className="space-y-12 pb-16">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-neutral-900 to-primary/90 text-white p-6 sm:p-10 md:p-14 shadow-2xl">
        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md border border-white/15">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>Ecossistema Vancin • Plataforma de Educação e Onboarding</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
            Capacitação contínua para acelerar a gestão e os resultados da sua empresa.
          </h1>

          <p className="text-base sm:text-lg text-slate-200 leading-relaxed font-normal">
            Domine o fluxo de trabalho com a Vancin, aprenda técnicas práticas de marketing, stories
            e feed, e evolua com mentorias exclusivas de empreendedores convidados.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              asChild
              size="lg"
              className="bg-white text-slate-950 hover:bg-slate-100 font-bold shadow-lg"
            >
              <Link to="/trilhas">
                <Compass className="mr-2 h-5 w-5" /> Começar pela Trilha
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-white/30 text-white hover:bg-white/10 font-semibold backdrop-blur-sm"
            >
              <Link to="/cursos">
                <GraduationCap className="mr-2 h-5 w-5" /> Explorar Todos os Cursos
              </Link>
            </Button>
            {isFuncionario && (
              <Button
                asChild
                variant="secondary"
                size="lg"
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold border-none shadow-md"
              >
                <Link to="/funcionario">
                  <ShieldCheck className="mr-2 h-5 w-5" /> Ambiente do Funcionário
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Efeito decorativo de fundo */}
        <div className="absolute -right-20 -bottom-20 w-96 h-96 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
      </section>

      {/* BARRA DE PESQUISA RÁPIDA */}
      <section className="bg-card border rounded-2xl p-4 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar aulas, cursos, instrutores ou temas (ex: Stories, DRE, Portal, Marketing)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 text-sm h-11 bg-muted/30"
          />
        </div>
      </section>

      {/* SEÇÃO 1: TRILHA DE ONBOARDING E TRILHAS EM DESTAQUE */}
      {!search && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b pb-4">
            <div>
              <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider mb-1">
                <Compass className="h-4 w-4" /> Jornadas Guiadas
              </div>
              <h2 className="text-2xl font-black tracking-tight text-foreground">
                Trilhas de Aprendizagem
              </h2>
            </div>
            <Link
              to="/trilhas"
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              Ver todas as trilhas <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tracks.map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                steps={trackSteps[track.id] || []}
                userProgress={progress}
                allLessons={allLessons}
              />
            ))}
          </div>
        </section>
      )}

      {/* SEÇÃO 2: ONBOARDING DE CLIENTES (CURSOS ESSENCIAIS) */}
      {!search && onboardingCourses.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b pb-4">
            <div>
              <span className="text-amber-500 font-bold text-xs uppercase tracking-wider mb-1 block">
                Primeiros Passos
              </span>
              <h2 className="text-2xl font-black tracking-tight text-foreground">
                Trilha de Onboarding de Clientes Vancin
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Cursos indispensáveis para você e sua equipe alinharem processos, ferramentas e
                aprovações.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {onboardingCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                progressPercent={user ? getCourseProgress(course.id) : undefined}
                isCompleted={user ? isCourseCompleted(course.id) : false}
              />
            ))}
          </div>
        </section>
      )}

      {/* SEÇÃO 3: CURSOS COM EMPREENDEDORES CONVIDADOS & GERAIS */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b pb-4">
          <div>
            <span className="text-primary font-bold text-xs uppercase tracking-wider mb-1 block">
              Conhecimento Prático
            </span>
            <h2 className="text-2xl font-black tracking-tight text-foreground">
              {search ? `Resultados da busca ("${search}")` : 'Cursos & Especialistas Convidados'}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Aprenda sobre empreendedorismo, vendas, finanças, gestão e produção de conteúdo para
              feed e stories.
            </p>
          </div>
          <Link
            to="/cursos"
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
          >
            Ver catálogo completo <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-muted/60 animate-pulse border" />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Nenhum curso encontrado para "{search}".
            </p>
            <p className="text-xs text-muted-foreground">
              Tente buscar por termos mais genéricos como "marketing", "stories" ou "gestão".
            </p>
            <Button variant="outline" size="sm" onClick={() => setSearch('')}>
              Limpar busca
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(search ? filteredCourses : guestCourses).map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                progressPercent={user ? getCourseProgress(course.id) : undefined}
                isCompleted={user ? isCourseCompleted(course.id) : false}
              />
            ))}
          </div>
        )}
      </section>

      {/* SEÇÃO 4: DIFERENCIAIS DA PLATAFORMA */}
      <section className="rounded-2xl bg-muted/40 border p-6 sm:p-8">
        <h3 className="text-lg font-bold text-foreground mb-4">
          Por que a Vancin Academy faz a diferença no seu negócio?
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs text-muted-foreground">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-foreground text-sm">
              <PlayCircle className="h-4 w-4 text-primary" />
              Aulas Diretas ao Ponto
            </div>
            <p>
              Vídeos objetivos, integrados via YouTube com alta velocidade e qualidade, sem
              enrolação.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-foreground text-sm">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Progresso e Avaliações Reais
            </div>
            <p>
              Marque o que já concluiu, veja sua evolução nas trilhas e tire dúvidas diretamente com
              a equipe.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-foreground text-sm">
              <Users className="h-4 w-4 text-blue-500" />
              Para Líderes e Equipes
            </div>
            <p>
              Cadastre seus colaboradores para que todos aprendam as mesmas diretrizes e operem com
              alta performance.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
