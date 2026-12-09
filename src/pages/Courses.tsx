import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Filter, GraduationCap, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CourseCard } from '@/components/CourseCard'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Course, CourseCategory, Lesson, LessonProgress } from '@/types/academy'

const categories: CourseCategory[] = [
  'Onboarding',
  'Marketing e Vendas',
  'Finanças',
  'Recursos Humanos',
  'Empreendedorismo',
  'Gestão',
]

export default function CoursesPage() {
  const { user, isFuncionario } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialCategory = searchParams.get('categoria') || ''
  const queryParam = searchParams.get('q') || ''

  const [courses, setCourses] = useState<Course[]>([])
  const [allLessons, setAllLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<LessonProgress[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory)
  const [search, setSearch] = useState(queryParam)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.title = 'Cursos e Módulos | Vancin Academy'
  }, [])

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        const list = await academyService.getCourses()
        // Filtrar curso de funcionários se o usuário não for funcionário
        const allowed = list.filter((c) => {
          if (c.audience === 'funcionarios') return isFuncionario
          return true
        })
        setCourses(allowed)

        // Carregar aulas para computar progresso
        if (allowed.length > 0) {
          const lList = await Promise.all(
            allowed.map((c) => academyService.getLessonsByCourse(c.id)),
          )
          setAllLessons(lList.flat())
        }

        if (user) {
          const pList = await academyService.getUserProgress(user.id)
          setProgress(pList)
        }
      } catch (err) {
        console.error('Erro ao carregar cursos:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user, isFuncionario])

  const handleCategorySelect = (cat: string) => {
    if (selectedCategory === cat) {
      setSelectedCategory('')
      searchParams.delete('categoria')
      setSearchParams(searchParams)
    } else {
      setSelectedCategory(cat)
      searchParams.set('categoria', cat)
      setSearchParams(searchParams)
    }
  }

  const filteredCourses = courses.filter((c) => {
    // Filtro por categoria
    if (selectedCategory && c.category !== selectedCategory) {
      return false
    }

    // Filtro por texto
    if (search.trim()) {
      const q = search.toLowerCase()
      const matchTitle = c.title.toLowerCase().includes(q)
      const matchInst = c.instructor.toLowerCase().includes(q)
      const matchDesc = c.description ? c.description.toLowerCase().includes(q) : false
      return matchTitle || matchInst || matchDesc
    }

    return true
  })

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
    <div className="space-y-8 pb-16">
      {/* CABEÇALHO */}
      <div className="relative overflow-hidden rounded-3xl bg-ink text-white p-7 sm:p-9 shadow-lg space-y-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl"
        />
        <div className="relative flex items-center gap-2 text-gold-300 font-bold text-xs uppercase tracking-wider">
          <GraduationCap className="h-4 w-4" /> Catálogo de Cursos
        </div>
        <h1 className="relative text-3xl font-black tracking-tight">
          Cursos e Capacitações Vancin
        </h1>
        <p className="relative text-sm text-white/70 max-w-2xl leading-relaxed">
          Navegue pelas aulas gravadas no YouTube, consulte os módulos organizados e desenvolva as
          principais competências da sua empresa com especialistas da Vancin e convidados.
        </p>
      </div>

      {/* FILTROS E BUSCA */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Pesquisar por título, instrutor ou palavra-chave..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 text-sm h-11"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Limpar busca"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* CATEGORIAS EM CHIPS */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-muted-foreground mr-1 flex items-center gap-1">
            <Filter className="h-3 w-3" /> Categorias:
          </span>
          <Button
            type="button"
            variant={selectedCategory === '' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleCategorySelect('')}
            className="text-xs h-7 px-3 rounded-full"
          >
            Todas ({courses.length})
          </Button>

          {categories.map((cat) => {
            const count = courses.filter((c) => c.category === cat).length
            return (
              <Button
                key={cat}
                type="button"
                variant={selectedCategory === cat ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleCategorySelect(cat)}
                className="text-xs h-7 px-3 rounded-full"
              >
                {cat} {count > 0 && <span className="ml-1 opacity-70">({count})</span>}
              </Button>
            )
          })}
        </div>
      </div>

      {/* LISTA DE CURSOS */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-muted/60 animate-pulse border" />
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-12 text-center space-y-3">
          <p className="text-base font-bold text-foreground">Nenhum curso encontrado</p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Não encontramos cursos com os filtros selecionados. Tente limpar os filtros de busca ou
            escolher outra categoria.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch('')
              setSelectedCategory('')
            }}
          >
            Restaurar Filtros
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              progressPercent={user ? getCourseProgress(course.id) : undefined}
              isCompleted={user ? isCourseCompleted(course.id) : false}
            />
          ))}
        </div>
      )}
    </div>
  )
}
