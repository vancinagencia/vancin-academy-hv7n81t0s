import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard,
  GraduationCap,
  Layers,
  Video,
  Compass,
  Users,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Lock,
  CheckCircle2,
  UserCheck,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type {
  Course,
  Module,
  Lesson,
  Track,
  TrackStep,
  User,
  CourseCategory,
} from '@/types/academy'

export default function AdminDashboardPage() {
  const { user, isAdmin, isLoading } = useAuth()

  const [activeTab, setActiveTab] = useState<
    'courses' | 'modules' | 'lessons' | 'tracks' | 'employees'
  >('courses')
  const [courses, setCourses] = useState<Course[]>([])
  const [modules, setModules] = useState<Module[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [tracks, setTracks] = useState<Track[]>([])
  const [trackSteps, setTrackSteps] = useState<TrackStep[]>([])
  const [usersList, setUsersList] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  // Modais de Criação/Edição
  const [courseModalOpen, setCourseModalOpen] = useState(false)
  const [moduleModalOpen, setModuleModalOpen] = useState(false)
  const [lessonModalOpen, setLessonModalOpen] = useState(false)
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false)
  const [trackModalOpen, setTrackModalOpen] = useState(false)
  const [stepModalOpen, setStepModalOpen] = useState(false)
  const [editingTrack, setEditingTrack] = useState<Partial<Track> | null>(null)
  const [editingStep, setEditingStep] = useState<Partial<TrackStep> | null>(null)

  // Itens em edição
  const [editingCourse, setEditingCourse] = useState<Partial<Course> | null>(null)
  const [editingModule, setEditingModule] = useState<Partial<Module> | null>(null)
  const [editingLesson, setEditingLesson] = useState<Partial<Lesson> | null>(null)
  const [employeeFormData, setEmployeeFormData] = useState<{
    name: string
    email: string
    role: 'funcionario' | 'aluno' | 'admin'
    password?: string
  }>({ name: '', email: '', role: 'funcionario', password: '' })

  const [submitting, setSubmitting] = useState(false)

  const loadAllData = async () => {
    if (!isAdmin) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      const [cList, tList, uList] = await Promise.all([
        academyService.getCourses(),
        academyService.getTracks(),
        academyService.getUsers().catch(() => []),
      ])

      setCourses(cList)
      setTracks(tList)
      setUsersList(uList)

      // Carregar módulos e aulas de todos os cursos
      const [allModsNested, allLessonsNested] = await Promise.all([
        Promise.all(cList.map((c) => academyService.getModulesByCourse(c.id))),
        Promise.all(cList.map((c) => academyService.getLessonsByCourse(c.id))),
      ])
      setModules(allModsNested.flat())
      setLessons(allLessonsNested.flat())

      // Carregar etapas de todas as trilhas
      const allStepsNested = await Promise.all(tList.map((t) => academyService.getTrackSteps(t.id)))
      setTrackSteps(allStepsNested.flat())
    } catch (err) {
      console.error('Erro ao carregar dados do admin:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'Dashboard Administrativo | Vancin Academy'
  }, [])

  useEffect(() => {
    loadAllData()
  }, [isAdmin])

  if (isLoading) {
    return (
      <div className="py-20 text-center text-xs text-muted-foreground">
        Verificando credenciais...
      </div>
    )
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mx-auto">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold">Acesso Restrito ao Time Vancin (Admin)</h1>
        <p className="text-xs text-muted-foreground">
          Esta área é reservada para a equipe de gestão da Vancin gerenciar cursos, módulos, aulas e
          funcionários.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Voltar ao Início</Link>
        </Button>
      </div>
    )
  }

  // --- HANDLERS: CURSOS ---
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCourse?.title || !editingCourse?.category || !editingCourse?.instructor) {
      toast.error('Preencha os campos obrigatórios (Título, Categoria e Instrutor).')
      return
    }

    setSubmitting(true)
    try {
      const slug =
        editingCourse.slug ||
        editingCourse.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
      const payload = {
        ...editingCourse,
        slug,
      }

      if (editingCourse.id) {
        await academyService.updateCourse(editingCourse.id, payload)
        toast.success('Curso atualizado com sucesso!')
      } else {
        await academyService.createCourse(payload)
        toast.success('Curso criado com sucesso!')
      }
      setCourseModalOpen(false)
      setEditingCourse(null)
      loadAllData()
    } catch (err) {
      toast.error('Erro ao salvar curso.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteCourse = async (id: string) => {
    if (
      !window.confirm(
        'Tem certeza que deseja excluir este curso? Módulos e aulas vinculados serão excluídos.',
      )
    )
      return
    try {
      await academyService.deleteCourse(id)
      toast.success('Curso excluído.')
      loadAllData()
    } catch {
      toast.error('Erro ao excluir curso.')
    }
  }

  // --- HANDLERS: MÓDULOS ---
  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingModule?.course || !editingModule?.title) {
      toast.error('Selecione o curso e informe o título do módulo.')
      return
    }

    setSubmitting(true)
    try {
      if (editingModule.id) {
        await academyService.updateModule(editingModule.id, editingModule)
        toast.success('Módulo atualizado!')
      } else {
        await academyService.createModule(editingModule)
        toast.success('Módulo criado!')
      }
      setModuleModalOpen(false)
      setEditingModule(null)
      loadAllData()
    } catch {
      toast.error('Erro ao salvar módulo.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteModule = async (id: string) => {
    if (!window.confirm('Excluir este módulo?')) return
    try {
      await academyService.deleteModule(id)
      toast.success('Módulo excluído.')
      loadAllData()
    } catch {
      toast.error('Erro ao excluir módulo.')
    }
  }

  // --- HANDLERS: AULAS ---
  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !editingLesson?.course ||
      !editingLesson?.module ||
      !editingLesson?.title
    ) {
      toast.error('Preencha os campos obrigatórios da aula.')
      return
    }

    setSubmitting(true)
    try {
      if (editingLesson.id) {
        await academyService.updateLesson(editingLesson.id, editingLesson)
        toast.success('Aula atualizada!')
      } else {
        await academyService.createLesson(editingLesson)
        toast.success('Aula criada!')
      }
      setLessonModalOpen(false)
      setEditingLesson(null)
      loadAllData()
    } catch {
      toast.error('Erro ao salvar aula.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteLesson = async (id: string) => {
    if (!window.confirm('Excluir esta aula?')) return
    try {
      await academyService.deleteLesson(id)
      toast.success('Aula excluída.')
      loadAllData()
    } catch {
      toast.error('Erro ao excluir aula.')
    }
  }

  const slugify = (text: string) =>
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')

  // --- HANDLERS: TRILHAS ---
  const handleSaveTrack = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTrack?.title) {
      toast.error('Informe o título da trilha.')
      return
    }

    setSubmitting(true)
    try {
      const payload = { ...editingTrack, slug: editingTrack.slug || slugify(editingTrack.title) }
      if (editingTrack.id) {
        await academyService.updateTrack(editingTrack.id, payload)
        toast.success('Trilha atualizada!')
      } else {
        await academyService.createTrack(payload)
        toast.success('Trilha criada!')
      }
      setTrackModalOpen(false)
      setEditingTrack(null)
      loadAllData()
    } catch {
      toast.error('Erro ao salvar trilha.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteTrack = async (id: string) => {
    if (!window.confirm('Excluir esta trilha? As etapas vinculadas a ela deixarão de aparecer.'))
      return
    try {
      await academyService.deleteTrack(id)
      toast.success('Trilha excluída.')
      loadAllData()
    } catch {
      toast.error('Erro ao excluir trilha.')
    }
  }

  // --- HANDLERS: ETAPAS DA TRILHA ---
  const handleSaveStep = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStep?.track || !editingStep?.course || !editingStep?.title) {
      toast.error('Selecione a trilha e o curso da etapa e informe o título.')
      return
    }

    setSubmitting(true)
    try {
      if (editingStep.id) {
        await academyService.updateTrackStep(editingStep.id, editingStep)
        toast.success('Etapa atualizada!')
      } else {
        await academyService.createTrackStep(editingStep)
        toast.success('Etapa criada!')
      }
      setStepModalOpen(false)
      setEditingStep(null)
      loadAllData()
    } catch {
      toast.error('Erro ao salvar etapa.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteStep = async (id: string) => {
    if (!window.confirm('Excluir esta etapa da trilha?')) return
    try {
      await academyService.deleteTrackStep(id)
      toast.success('Etapa excluída.')
      loadAllData()
    } catch {
      toast.error('Erro ao excluir etapa.')
    }
  }

  // --- REORDENAÇÃO: troca o item com o vizinho e renumera a lista ---
  const moveItem = async (
    list: { id: string }[],
    item: { id: string },
    dir: 'up' | 'down',
    applyOrder: (id: string, value: number) => Promise<unknown>,
  ) => {
    const sorted = [...list]
    const idx = sorted.findIndex((i) => i.id === item.id)
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1
    if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return
    ;[sorted[idx], sorted[swapIdx]] = [sorted[swapIdx], sorted[idx]]
    try {
      for (let i = 0; i < sorted.length; i++) {
        await applyOrder(sorted[i].id, i + 1)
      }
      toast.success('Ordem atualizada!')
      loadAllData()
    } catch {
      toast.error('Erro ao reordenar.')
    }
  }

  // --- HANDLERS: FUNCIONÁRIOS ---
  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!employeeFormData.name || !employeeFormData.email) {
      toast.error('Nome e e-mail são obrigatórios.')
      return
    }

    setSubmitting(true)
    try {
      await academyService.saveEmployeeUser(employeeFormData)
      toast.success('Conta de funcionário configurada com sucesso!')
      setEmployeeModalOpen(false)
      setEmployeeFormData({ name: '', email: '', role: 'funcionario', password: '' })
      loadAllData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao gerenciar funcionário.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8 pb-16">
      {/* CABEÇALHO */}
      <div className="border-b pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider mb-1">
            <LayoutDashboard className="h-4 w-4" /> Gestão Geral
          </div>
          <h1 className="text-3xl font-black tracking-tight text-foreground">
            Painel da Equipe Vancin
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Crie e edite cursos, módulos, aulas no YouTube, trilhas e gerencie o acesso de
            colaboradores da agência.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              setEditingCourse({
                category: 'Marketing e Vendas',
                instructor: 'Equipe Vancin',
                audience: 'todos',
                is_onboarding: false,
                order: courses.length + 1,
              })
              setCourseModalOpen(true)
            }}
            className="text-xs font-semibold"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Novo Curso
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setEmployeeModalOpen(true)}
            className="text-xs font-semibold"
          >
            <Users className="mr-1.5 h-3.5 w-3.5" /> Adicionar Colaborador
          </Button>
        </div>
      </div>

      {/* TABS DE GERENCIAMENTO */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList className="grid grid-cols-2 sm:grid-cols-5 w-full mb-6">
          <TabsTrigger value="courses" className="flex items-center gap-1.5 text-xs">
            <GraduationCap className="h-3.5 w-3.5" /> Cursos ({courses.length})
          </TabsTrigger>
          <TabsTrigger value="modules" className="flex items-center gap-1.5 text-xs">
            <Layers className="h-3.5 w-3.5" /> Módulos ({modules.length})
          </TabsTrigger>
          <TabsTrigger value="lessons" className="flex items-center gap-1.5 text-xs">
            <Video className="h-3.5 w-3.5" /> Aulas ({lessons.length})
          </TabsTrigger>
          <TabsTrigger value="tracks" className="flex items-center gap-1.5 text-xs">
            <Compass className="h-3.5 w-3.5" /> Trilhas ({tracks.length})
          </TabsTrigger>
          <TabsTrigger value="employees" className="flex items-center gap-1.5 text-xs">
            <UserCheck className="h-3.5 w-3.5" /> Usuários ({usersList.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: CURSOS */}
        <TabsContent value="courses" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold">Cursos Cadastrados</h3>
            <Button
              size="sm"
              onClick={() => {
                setEditingCourse({
                  category: 'Marketing e Vendas',
                  instructor: 'Equipe Vancin',
                  audience: 'todos',
                  is_onboarding: false,
                  order: courses.length + 1,
                })
                setCourseModalOpen(true)
              }}
              className="text-xs"
            >
              <Plus className="mr-1 h-3 w-3" /> Criar Curso
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.map((c) => (
              <Card key={c.id} className="border flex flex-col justify-between">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <Badge variant="outline" className="text-[10px]">
                          {c.category}
                        </Badge>
                        {c.is_onboarding && (
                          <Badge className="text-[10px] bg-amber-500 text-amber-950">
                            Onboarding
                          </Badge>
                        )}
                        {c.audience === 'funcionarios' && (
                          <Badge className="text-[10px] bg-purple-600 text-white">Interno</Badge>
                        )}
                      </div>
                      <CardTitle className="text-sm font-bold text-foreground line-clamp-1">
                        {c.title}
                      </CardTitle>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={`Mover ${c.title} para cima`}
                        onClick={() =>
                          moveItem(courses, c, 'up', (id, v) =>
                            academyService.updateCourse(id, { order: v }),
                          )
                        }
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={`Mover ${c.title} para baixo`}
                        onClick={() =>
                          moveItem(courses, c, 'down', (id, v) =>
                            academyService.updateCourse(id, { order: v }),
                          )
                        }
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={`Editar ${c.title}`}
                        onClick={() => {
                          setEditingCourse(c)
                          setCourseModalOpen(true)
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        aria-label={`Excluir ${c.title}`}
                        onClick={() => handleDeleteCourse(c.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  {c.description && (
                    <CardDescription className="text-xs line-clamp-2 mt-1">
                      {c.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="p-4 pt-1 text-xs text-muted-foreground flex justify-between items-center border-t mt-3 bg-muted/20">
                  <span>
                    Instrutor: <strong className="text-foreground">{c.instructor}</strong>
                  </span>
                  <Link
                    to={`/cursos/${c.slug}`}
                    className="text-primary hover:underline font-semibold"
                  >
                    Ver Página
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 2: MÓDULOS */}
        <TabsContent value="modules" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold">Módulos Estruturados</h3>
            <Button
              size="sm"
              onClick={() => {
                setEditingModule({
                  course: courses[0]?.id || '',
                  order: modules.length + 1,
                })
                setModuleModalOpen(true)
              }}
              className="text-xs"
            >
              <Plus className="mr-1 h-3 w-3" /> Criar Módulo
            </Button>
          </div>

          <div className="space-y-3">
            {modules.map((m) => {
              const parentCourse = courses.find((c) => c.id === m.course)
              const modLessonsCount = lessons.filter((l) => l.module === m.id).length

              return (
                <div
                  key={m.id}
                  className="p-4 rounded-xl border bg-card flex items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                      Curso: {parentCourse ? parentCourse.title : 'Desconhecido'}
                    </span>
                    <strong className="text-sm text-foreground">
                      {m.order ? `${m.order}. ` : ''}
                      {m.title}
                    </strong>
                    {m.description && (
                      <p className="text-muted-foreground mt-0.5">{m.description}</p>
                    )}
                    <span className="text-[10px] text-muted-foreground block mt-1">
                      {modLessonsCount}{' '}
                      {modLessonsCount === 1 ? 'aula vinculada' : 'aulas vinculadas'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Mover ${m.title} para cima`}
                      onClick={() =>
                        moveItem(
                          modules.filter((x) => x.course === m.course),
                          m,
                          'up',
                          (id, v) => academyService.updateModule(id, { order: v }),
                        )
                      }
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Mover ${m.title} para baixo`}
                      onClick={() =>
                        moveItem(
                          modules.filter((x) => x.course === m.course),
                          m,
                          'down',
                          (id, v) => academyService.updateModule(id, { order: v }),
                        )
                      }
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Editar ${m.title}`}
                      onClick={() => {
                        setEditingModule(m)
                        setModuleModalOpen(true)
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      aria-label={`Excluir ${m.title}`}
                      onClick={() => handleDeleteModule(m.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </TabsContent>

        {/* TAB 3: AULAS */}
        <TabsContent value="lessons" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold">Aulas e Vídeos do YouTube</h3>
            <Button
              size="sm"
              onClick={() => {
                setEditingLesson({
                  course: courses[0]?.id || '',
                  module: modules[0]?.id || '',
                  order: lessons.length + 1,
                  duration_minutes: 15,
                })
                setLessonModalOpen(true)
              }}
              className="text-xs"
            >
              <Plus className="mr-1 h-3 w-3" /> Nova Aula
            </Button>
          </div>

          <div className="space-y-3">
            {lessons.map((l) => {
              const cObj = courses.find((c) => c.id === l.course)
              const mObj = modules.find((m) => m.id === l.module)

              return (
                <div
                  key={l.id}
                  className="p-4 rounded-xl border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm">{l.title}</span>
                      {l.duration_minutes && (
                        <Badge variant="outline" className="text-[10px]">
                          {l.duration_minutes} min
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground flex flex-wrap gap-2">
                      <span>
                        Curso: <strong>{cObj?.title || 'N/A'}</strong>
                      </span>
                      <span>
                        • Módulo: <strong>{mObj?.title || 'N/A'}</strong>
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate max-w-lg">
                      Link YouTube:{' '}
                      {l.youtube_url ? (
                        <code className="bg-muted px-1 rounded">{l.youtube_url}</code>
                      ) : (
                        <em>vídeo em breve</em>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Button asChild variant="outline" size="sm" className="h-7 text-xs">
                      <Link to={`/aulas/${l.id}`}>Ver Aula</Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Mover ${l.title} para cima`}
                      onClick={() =>
                        moveItem(
                          lessons.filter((x) => x.module === l.module),
                          l,
                          'up',
                          (id, v) => academyService.updateLesson(id, { order: v }),
                        )
                      }
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Mover ${l.title} para baixo`}
                      onClick={() =>
                        moveItem(
                          lessons.filter((x) => x.module === l.module),
                          l,
                          'down',
                          (id, v) => academyService.updateLesson(id, { order: v }),
                        )
                      }
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Editar ${l.title}`}
                      onClick={() => {
                        setEditingLesson(l)
                        setLessonModalOpen(true)
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      aria-label={`Excluir ${l.title}`}
                      onClick={() => handleDeleteLesson(l.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </TabsContent>

        {/* TAB 4: TRILHAS */}
        <TabsContent value="tracks" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold">Trilhas de Aprendizagem e Etapas</h3>
            <Button
              size="sm"
              onClick={() => {
                setEditingTrack({ is_onboarding: false, order: tracks.length + 1 })
                setTrackModalOpen(true)
              }}
              className="text-xs"
            >
              <Plus className="mr-1 h-3 w-3" /> Criar Trilha
            </Button>
          </div>

          <div className="space-y-4">
            {tracks.map((t) => {
              const trackStepList = trackSteps
                .filter((s) => s.track === t.id)
                .sort((a, b) => a.step_number - b.step_number)

              return (
                <Card key={t.id} className="border">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                          <Badge variant="outline" className="text-[10px]">
                            {t.slug === 'trilha-interna-vancin' ? 'Interna' : 'Geral'}
                          </Badge>
                          {t.is_onboarding && (
                            <Badge className="text-[10px] bg-amber-500 text-amber-950">
                              Onboarding
                            </Badge>
                          )}
                          {t.target_audience && (
                            <span className="text-[10px] text-muted-foreground">
                              Público: {t.target_audience}
                            </span>
                          )}
                        </div>
                        <CardTitle className="text-base font-bold text-foreground">
                          {t.title}
                        </CardTitle>
                        {t.description && (
                          <CardDescription className="text-xs mt-1">
                            {t.description}
                          </CardDescription>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Mover ${t.title} para cima`}
                          onClick={() =>
                            moveItem(tracks, t, 'up', (id, v) =>
                              academyService.updateTrack(id, { order: v }),
                            )
                          }
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Mover ${t.title} para baixo`}
                          onClick={() =>
                            moveItem(tracks, t, 'down', (id, v) =>
                              academyService.updateTrack(id, { order: v }),
                            )
                          }
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Editar ${t.title}`}
                          onClick={() => {
                            setEditingTrack(t)
                            setTrackModalOpen(true)
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          aria-label={`Excluir ${t.title}`}
                          onClick={() => handleDeleteTrack(t.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-4 pt-2 space-y-2">
                    {trackStepList.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Nenhuma etapa cadastrada nesta trilha ainda.
                      </p>
                    ) : (
                      trackStepList.map((s) => {
                        const stepCourse = courses.find((c) => c.id === s.course)
                        return (
                          <div
                            key={s.id}
                            className="p-3 rounded-xl border bg-muted/20 flex items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <span className="font-bold text-foreground">
                                {s.step_number}. {s.title}
                              </span>
                              <span className="block text-[11px] text-muted-foreground">
                                Curso: {stepCourse?.title || 'N/A'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label={`Mover etapa ${s.title} para cima`}
                                onClick={() =>
                                  moveItem(trackStepList, s, 'up', (id, v) =>
                                    academyService.updateTrackStep(id, { step_number: v }),
                                  )
                                }
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label={`Mover etapa ${s.title} para baixo`}
                                onClick={() =>
                                  moveItem(trackStepList, s, 'down', (id, v) =>
                                    academyService.updateTrackStep(id, { step_number: v }),
                                  )
                                }
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label={`Editar etapa ${s.title}`}
                                onClick={() => {
                                  setEditingStep(s)
                                  setStepModalOpen(true)
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive"
                                aria-label={`Excluir etapa ${s.title}`}
                                onClick={() => handleDeleteStep(s.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        )
                      })
                    )}

                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs"
                      onClick={() => {
                        setEditingStep({ track: t.id, step_number: trackStepList.length + 1 })
                        setStepModalOpen(true)
                      }}
                    >
                      <Plus className="mr-1 h-3 w-3" /> Nova Etapa
                    </Button>
                  </CardContent>
                </Card>
              )
            })}

            {tracks.length === 0 && (
              <p className="text-xs text-muted-foreground border border-dashed rounded-xl p-6 text-center">
                Nenhuma trilha criada ainda. Clique em "Criar Trilha" para começar.
              </p>
            )}
          </div>
        </TabsContent>

        {/* TAB 5: USUÁRIOS E FUNCIONÁRIOS */}
        <TabsContent value="employees" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold">Gerenciamento de Contas e Funcionários</h3>
              <p className="text-xs text-muted-foreground">
                Colaboradores com papel de "funcionário" ganham acesso automático ao Ambiente
                Exclusivo e trilha interna.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setEmployeeFormData({ name: '', email: '', role: 'funcionario', password: '' })
                setEmployeeModalOpen(true)
              }}
              className="text-xs"
            >
              <Plus className="mr-1 h-3 w-3" /> Adicionar Conta
            </Button>
          </div>

          <div className="space-y-2">
            {usersList.map((u) => (
              <div
                key={u.id}
                className="p-3.5 rounded-xl border bg-card flex items-center justify-between gap-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground">{u.name}</span>
                    <Badge
                      className={`text-[10px] ${
                        u.role === 'admin'
                          ? 'bg-rose-500 text-white'
                          : u.role === 'funcionario'
                            ? 'bg-purple-600 text-white'
                            : 'bg-muted text-foreground'
                      }`}
                    >
                      {u.role === 'admin'
                        ? 'Admin Vancin'
                        : u.role === 'funcionario'
                          ? 'Funcionário'
                          : 'Aluno'}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-muted-foreground">{u.email}</span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => {
                      setEmployeeFormData({
                        name: u.name,
                        email: u.email,
                        role: u.role,
                        password: '',
                      })
                      setEmployeeModalOpen(true)
                    }}
                  >
                    Editar Papel
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* MODAL CURSO */}
      <Dialog open={courseModalOpen} onOpenChange={setCourseModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingCourse?.id ? 'Editar Curso' : 'Novo Curso'}</DialogTitle>
            <DialogDescription>Preencha os detalhes do curso.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCourse} className="space-y-3 text-xs">
            <div>
              <label htmlFor="course-title" className="font-semibold block mb-1">
                Título do Curso *
              </label>
              <Input
                id="course-title"
                value={editingCourse?.title || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="course-description" className="font-semibold block mb-1">
                Descrição
              </label>
              <Textarea
                id="course-description"
                value={editingCourse?.description || ''}
                onChange={(e) =>
                  setEditingCourse({ ...editingCourse, description: e.target.value })
                }
                className="min-h-[70px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="course-category" className="font-semibold block mb-1">
                  Categoria *
                </label>
                <select
                  id="course-category"
                  value={editingCourse?.category || 'Marketing e Vendas'}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, category: e.target.value as any })
                  }
                  className="w-full h-9 rounded-md border bg-background px-3 text-xs"
                >
                  <option value="Onboarding">Onboarding</option>
                  <option value="Marketing e Vendas">Marketing e Vendas</option>
                  <option value="Finanças">Finanças</option>
                  <option value="Recursos Humanos">Recursos Humanos</option>
                  <option value="Empreendedorismo">Empreendedorismo</option>
                  <option value="Gestão">Gestão</option>
                </select>
              </div>
              <div>
                <label htmlFor="course-audience" className="font-semibold block mb-1">
                  Público Alvo
                </label>
                <select
                  id="course-audience"
                  value={editingCourse?.audience || 'todos'}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, audience: e.target.value as any })
                  }
                  className="w-full h-9 rounded-md border bg-background px-3 text-xs"
                >
                  <option value="todos">Todos (Geral)</option>
                  <option value="clientes">Clientes</option>
                  <option value="funcionarios">Apenas Funcionários</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="course-instructor" className="font-semibold block mb-1">
                  Instrutor *
                </label>
                <Input
                  id="course-instructor"
                  value={editingCourse?.instructor || ''}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, instructor: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label htmlFor="course-instructor-role" className="font-semibold block mb-1">
                  Cargo do Instrutor
                </label>
                <Input
                  id="course-instructor-role"
                  value={editingCourse?.instructor_role || ''}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, instructor_role: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <label htmlFor="course-cover-image" className="font-semibold block mb-1">
                URL da Imagem de Capa
              </label>
              <Input
                id="course-cover-image"
                value={editingCourse?.cover_image || ''}
                onChange={(e) =>
                  setEditingCourse({ ...editingCourse, cover_image: e.target.value })
                }
                placeholder="https://img.usecurling.com/p/800/450?q=education"
              />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="is_onboarding_check"
                checked={!!editingCourse?.is_onboarding}
                onChange={(e) =>
                  setEditingCourse({ ...editingCourse, is_onboarding: e.target.checked })
                }
              />
              <label htmlFor="is_onboarding_check">
                Faz parte do Onboarding oficial de clientes
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCourseModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? 'Salvando...' : 'Salvar Curso'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL MÓDULO */}
      <Dialog open={moduleModalOpen} onOpenChange={setModuleModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingModule?.id ? 'Editar Módulo' : 'Novo Módulo'}</DialogTitle>
            <DialogDescription>Módulos agrupam aulas sequenciais.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveModule} className="space-y-3 text-xs">
            <div>
              <label htmlFor="module-course-select" className="font-semibold block mb-1">
                Curso Vinculado *
              </label>
              <select
                id="module-course-select"
                value={editingModule?.course || ''}
                onChange={(e) => setEditingModule({ ...editingModule, course: e.target.value })}
                className="w-full h-9 rounded-md border bg-background px-3 text-xs"
                required
              >
                <option value="">Selecione o curso</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="module-title" className="font-semibold block mb-1">
                Título do Módulo *
              </label>
              <Input
                id="module-title"
                value={editingModule?.title || ''}
                onChange={(e) => setEditingModule({ ...editingModule, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="module-description" className="font-semibold block mb-1">
                Descrição
              </label>
              <Textarea
                id="module-description"
                value={editingModule?.description || ''}
                onChange={(e) =>
                  setEditingModule({ ...editingModule, description: e.target.value })
                }
              />
            </div>
            <div>
              <label htmlFor="module-order" className="font-semibold block mb-1">
                Ordem
              </label>
              <Input
                id="module-order"
                type="number"
                value={editingModule?.order ?? 1}
                onChange={(e) =>
                  setEditingModule({ ...editingModule, order: Number(e.target.value) })
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModuleModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? 'Salvando...' : 'Salvar Módulo'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL AULA */}
      <Dialog open={lessonModalOpen} onOpenChange={setLessonModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingLesson?.id ? 'Editar Aula' : 'Nova Aula'}</DialogTitle>
            <DialogDescription>Cadastre o vídeo do YouTube e descrição da aula.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveLesson} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="lesson-course-select" className="font-semibold block mb-1">
                  Curso *
                </label>
                <select
                  id="lesson-course-select"
                  value={editingLesson?.course || ''}
                  onChange={(e) => {
                    const cId = e.target.value
                    const firstMod = modules.find((m) => m.course === cId)?.id || ''
                    setEditingLesson({ ...editingLesson, course: cId, module: firstMod })
                  }}
                  className="w-full h-9 rounded-md border bg-background px-3 text-xs"
                  required
                >
                  <option value="">Selecione o curso</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="lesson-module-select" className="font-semibold block mb-1">
                  Módulo *
                </label>
                <select
                  id="lesson-module-select"
                  value={editingLesson?.module || ''}
                  onChange={(e) => setEditingLesson({ ...editingLesson, module: e.target.value })}
                  className="w-full h-9 rounded-md border bg-background px-3 text-xs"
                  required
                >
                  <option value="">Selecione o módulo</option>
                  {modules
                    .filter((m) => !editingLesson?.course || m.course === editingLesson.course)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="lesson-title" className="font-semibold block mb-1">
                Título da Aula *
              </label>
              <Input
                id="lesson-title"
                value={editingLesson?.title || ''}
                onChange={(e) => setEditingLesson({ ...editingLesson, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="lesson-youtube-url" className="font-semibold block mb-1">
                Link do Vídeo no YouTube{' '}
                <span className="font-normal text-muted-foreground">
                  (opcional: sem link, a aula mostra "vídeo em breve")
                </span>
              </label>
              <Input
                id="lesson-youtube-url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={editingLesson?.youtube_url || ''}
                onChange={(e) =>
                  setEditingLesson({ ...editingLesson, youtube_url: e.target.value })
                }
              />
            </div>
            <div>
              <label htmlFor="lesson-description" className="font-semibold block mb-1">
                Descrição e Pontos Abordados
              </label>
              <Textarea
                id="lesson-description"
                value={editingLesson?.description || ''}
                onChange={(e) =>
                  setEditingLesson({ ...editingLesson, description: e.target.value })
                }
                className="min-h-[70px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="lesson-duration" className="font-semibold block mb-1">
                  Duração (minutos)
                </label>
                <Input
                  id="lesson-duration"
                  type="number"
                  value={editingLesson?.duration_minutes ?? 15}
                  onChange={(e) =>
                    setEditingLesson({ ...editingLesson, duration_minutes: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <label htmlFor="lesson-order" className="font-semibold block mb-1">
                  Ordem no Módulo
                </label>
                <Input
                  id="lesson-order"
                  type="number"
                  value={editingLesson?.order ?? 1}
                  onChange={(e) =>
                    setEditingLesson({ ...editingLesson, order: Number(e.target.value) })
                  }
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLessonModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? 'Salvando...' : 'Salvar Aula'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL TRILHA */}
      <Dialog open={trackModalOpen} onOpenChange={setTrackModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTrack?.id ? 'Editar Trilha' : 'Nova Trilha'}</DialogTitle>
            <DialogDescription>
              Trilhas agrupam cursos em etapas sequenciais de aprendizagem.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTrack} className="space-y-3 text-xs">
            <div>
              <label htmlFor="track-title" className="font-semibold block mb-1">
                Título da Trilha *
              </label>
              <Input
                id="track-title"
                value={editingTrack?.title || ''}
                onChange={(e) => setEditingTrack({ ...editingTrack, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="track-description" className="font-semibold block mb-1">
                Descrição
              </label>
              <Textarea
                id="track-description"
                value={editingTrack?.description || ''}
                onChange={(e) => setEditingTrack({ ...editingTrack, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="track-order" className="font-semibold block mb-1">
                  Ordem de exibição
                </label>
                <Input
                  id="track-order"
                  type="number"
                  value={editingTrack?.order ?? tracks.length + 1}
                  onChange={(e) =>
                    setEditingTrack({ ...editingTrack, order: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <label htmlFor="track-audience" className="font-semibold block mb-1">
                  Público Alvo
                </label>
                <Input
                  id="track-audience"
                  value={editingTrack?.target_audience || ''}
                  onChange={(e) =>
                    setEditingTrack({ ...editingTrack, target_audience: e.target.value })
                  }
                  placeholder="Ex: Clientes novos"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="track-onboarding-check"
                checked={!!editingTrack?.is_onboarding}
                onChange={(e) =>
                  setEditingTrack({ ...editingTrack, is_onboarding: e.target.checked })
                }
              />
              <label htmlFor="track-onboarding-check">Trilha de onboarding oficial</label>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTrackModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? 'Salvando...' : 'Salvar Trilha'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL ETAPA DA TRILHA */}
      <Dialog open={stepModalOpen} onOpenChange={setStepModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingStep?.id ? 'Editar Etapa' : 'Nova Etapa'}</DialogTitle>
            <DialogDescription>
              Cada etapa vincula um curso a uma posição da trilha.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveStep} className="space-y-3 text-xs">
            <div>
              <label htmlFor="step-track-select" className="font-semibold block mb-1">
                Trilha *
              </label>
              <select
                id="step-track-select"
                value={editingStep?.track || ''}
                onChange={(e) => setEditingStep({ ...editingStep, track: e.target.value })}
                className="w-full h-9 rounded-md border bg-background px-3 text-xs"
                required
              >
                <option value="">Selecione a trilha</option>
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="step-course-select" className="font-semibold block mb-1">
                Curso Vinculado *
              </label>
              <select
                id="step-course-select"
                value={editingStep?.course || ''}
                onChange={(e) => setEditingStep({ ...editingStep, course: e.target.value })}
                className="w-full h-9 rounded-md border bg-background px-3 text-xs"
                required
              >
                <option value="">Selecione o curso</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="step-title" className="font-semibold block mb-1">
                Título da Etapa *
              </label>
              <Input
                id="step-title"
                value={editingStep?.title || ''}
                onChange={(e) => setEditingStep({ ...editingStep, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="step-description" className="font-semibold block mb-1">
                Descrição
              </label>
              <Textarea
                id="step-description"
                value={editingStep?.description || ''}
                onChange={(e) => setEditingStep({ ...editingStep, description: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="step-number" className="font-semibold block mb-1">
                Número da Etapa
              </label>
              <Input
                id="step-number"
                type="number"
                value={editingStep?.step_number ?? 1}
                onChange={(e) =>
                  setEditingStep({ ...editingStep, step_number: Number(e.target.value) })
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStepModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? 'Salvando...' : 'Salvar Etapa'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL FUNCIONÁRIO */}
      <Dialog open={employeeModalOpen} onOpenChange={setEmployeeModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Gerenciar Conta de Colaborador</DialogTitle>
            <DialogDescription>
              Adicione ou altere o papel de um membro da equipe para liberar acesso ao Ambiente
              Exclusivo.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEmployee} className="space-y-3 text-xs">
            <div>
              <label htmlFor="employee-name" className="font-semibold block mb-1">
                Nome Completo *
              </label>
              <Input
                id="employee-name"
                value={employeeFormData.name}
                onChange={(e) => setEmployeeFormData({ ...employeeFormData, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="employee-email" className="font-semibold block mb-1">
                E-mail Corporativo *
              </label>
              <Input
                id="employee-email"
                type="email"
                value={employeeFormData.email}
                onChange={(e) =>
                  setEmployeeFormData({ ...employeeFormData, email: e.target.value })
                }
                required
              />
            </div>
            <div>
              <label htmlFor="employee-role" className="font-semibold block mb-1">
                Papel de Acesso *
              </label>
              <select
                id="employee-role"
                value={employeeFormData.role}
                onChange={(e) =>
                  setEmployeeFormData({ ...employeeFormData, role: e.target.value as any })
                }
                className="w-full h-9 rounded-md border bg-background px-3 text-xs"
              >
                <option value="funcionario">
                  Funcionário (Ambiente Exclusivo + Cursos Gerais)
                </option>
                <option value="admin">Administrador (Gestão de Todo o Sistema)</option>
                <option value="aluno">Aluno (Apenas Conteúdo Geral de Clientes)</option>
              </select>
            </div>
            <div>
              <label htmlFor="employee-password" className="font-semibold block mb-1">
                Senha Inicial (Opcional - padrão: Vancin@2025)
              </label>
              <Input
                id="employee-password"
                type="password"
                placeholder="Deixe em branco para manter ou usar padrão"
                value={employeeFormData.password || ''}
                onChange={(e) =>
                  setEmployeeFormData({ ...employeeFormData, password: e.target.value })
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEmployeeModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? 'Salvando...' : 'Salvar Conta'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
