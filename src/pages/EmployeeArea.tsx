import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  ShieldCheck,
  Lock,
  Sparkles,
  BookOpen,
  Compass,
  ArrowRight,
  GraduationCap,
  Users,
  CheckCircle2,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CourseCard } from '@/components/CourseCard'
import { TrackCard } from '@/components/TrackCard'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Course, Track, TrackStep, Lesson, LessonProgress } from '@/types/academy'

export default function EmployeeAreaPage() {
  const { user, isFuncionario, isLoading } = useAuth()
  const [internalCourse, setInternalCourse] = useState<Course | null>(null)
  const [internalTrack, setInternalTrack] = useState<Track | null>(null)
  const [trackSteps, setTrackSteps] = useState<TrackStep[]>([])
  const [allCourses, setAllCourses] = useState<Course[]>([])
  const [allLessons, setAllLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<LessonProgress[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.title = 'Ambiente Exclusivo do Funcionário | Vancin Academy'
  }, [])

  useEffect(() => {
    async function load() {
      if (!isFuncionario) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const [cList, tList] = await Promise.all([
          academyService.getCourses(),
          academyService.getTracks(),
        ])

        setAllCourses(cList)

        // Curso interno
        const intCourse = cList.find(
          (c) => c.slug === 'capacitacao-interna-vancin' || c.audience === 'funcionarios',
        )
        if (intCourse) setInternalCourse(intCourse)

        // Trilha interna
        const intTrack = tList.find((t) => t.slug === 'trilha-interna-vancin')
        if (intTrack) {
          setInternalTrack(intTrack)
          const steps = await academyService.getTrackSteps(intTrack.id)
          setTrackSteps(steps)
        }

        const nestedLessons = await Promise.all(
          cList.map((c) => academyService.getLessonsByCourse(c.id)),
        )
        setAllLessons(nestedLessons.flat())

        if (user) {
          const userProg = await academyService.getUserProgress(user.id)
          setProgress(userProg)
        }
      } catch (err) {
        console.error('Erro ao carregar área do funcionário:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user, isFuncionario])

  if (isLoading) {
    return (
      <div className="py-20 text-center text-xs text-muted-foreground">
        Carregando permissões...
      </div>
    )
  }

  // Se não for funcionário ou admin, nega o acesso e exibe tela explicativa
  if (!user || !isFuncionario) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mx-auto">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold">Acesso Restrito a Colaboradores</h1>
        <p className="text-xs text-muted-foreground leading-relaxed">
          O Ambiente Exclusivo do Funcionário contém o playbook de cultura, processos e a trilha
          interna de capacitação da Vancin. Esta seção é acessível apenas com login de funcionário
          ou administrador.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Voltar para a Página Inicial</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-10 pb-16">
      {/* BANNER DO AMBIENTE EXCLUSIVO */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950 via-slate-900 to-neutral-900 text-white p-6 sm:p-10 shadow-xl border border-purple-800/30">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-purple-500/20 px-3.5 py-1 text-xs font-semibold text-purple-200 border border-purple-500/30">
            <ShieldCheck className="h-4 w-4 text-purple-400" />
            <span>Ecossistema Vancin • Ambiente Interno da Equipe</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
            Trilha Interna e Capacitação da Equipe Vancin
          </h1>

          <p className="text-sm text-purple-100/90 leading-relaxed">
            Bem-vindo ao seu espaço de formação. Aqui você acessa nossos manuais internos,
            diretrizes de atendimento a clientes, padrões criativos e toda a grade de cursos gerais
            do ecossistema.
          </p>

          <div className="flex items-center gap-3 pt-1 text-xs text-purple-200">
            <span className="flex items-center gap-1 font-semibold">
              <Users className="h-4 w-4" /> Colaborador ativo: {user.name}
            </span>
          </div>
        </div>

        <div className="absolute -right-10 -bottom-10 w-80 h-80 rounded-full bg-purple-600/15 blur-3xl pointer-events-none" />
      </section>

      {/* SEÇÃO 1: A TRILHA INTERNA DE CAPACITAÇÃO */}
      {internalTrack && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <span className="text-purple-600 dark:text-purple-400 font-bold text-xs uppercase tracking-wider block mb-1">
                Jornada do Colaborador
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <Compass className="h-6 w-6 text-purple-600" /> {internalTrack.title}
              </h2>
            </div>
            <Button
              asChild
              size="sm"
              className="bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs"
            >
              <Link to={`/trilhas/${internalTrack.slug}`}>
                Abrir Trilha Completa <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <TrackCard
                track={internalTrack}
                steps={trackSteps}
                userProgress={progress}
                allLessons={allLessons}
              />
            </div>

            {/* CURSO EXCLUSIVO DESTAQUE */}
            {internalCourse && (
              <div className="flex flex-col">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">
                  Curso Obrigatório de Entrada:
                </span>
                <CourseCard course={internalCourse} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* SEÇÃO 2: DIRETRIZES E PLAYBOOK INTERNO */}
      <section className="rounded-2xl bg-muted/40 border p-6 space-y-4">
        <h3 className="text-base font-bold text-foreground flex items-center gap-2">
          <FileText className="h-4 w-4 text-purple-600" /> Pilares da Cultura e Padrão de Entrega
          Vancin
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-muted-foreground">
          <div className="p-4 rounded-xl bg-background border space-y-1.5">
            <span className="font-bold text-foreground block text-sm">1. Clareza e Agilidade</span>
            <p>
              Comunicação transparente com o cliente, alinhando prazos realistas e registrando cada
              solicitação no portal.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-background border space-y-1.5">
            <span className="font-bold text-foreground block text-sm">
              2. Padrão Estético de Excelência
            </span>
            <p>
              Revisão minuciosa de copy, contraste, identidade visual e ortografia antes de qualquer
              envio de aprovação.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-background border space-y-1.5">
            <span className="font-bold text-foreground block text-sm">
              3. Foco em Crescimento Real
            </span>
            <p>
              Não entregamos apenas posts: ajudamos nossos clientes a construírem marcas sólidas e
              venderem mais.
            </p>
          </div>
        </div>
      </section>

      {/* SEÇÃO 3: TODO O CONTEÚDO GERAL TAMBÉM DISPONÍVEL */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <span className="text-primary font-bold text-xs uppercase tracking-wider block mb-1">
              Capacitação Multidisciplinar
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <GraduationCap className="h-6 w-6 text-primary" /> Todo o Conteúdo Geral da Academy
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Como membro da Vancin, você tem acesso irrestrito a todos os cursos dos empreendedores
              convidados e trilhas de clientes.
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="text-xs">
            <Link to="/cursos">Ver Catálogo Completo</Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {allCourses
            .filter((c) => c.audience !== 'funcionarios')
            .slice(0, 6)
            .map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
        </div>
      </section>
    </div>
  )
}
