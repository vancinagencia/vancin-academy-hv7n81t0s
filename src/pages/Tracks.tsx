import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Compass,
  CheckCircle2,
  Circle,
  ArrowRight,
  BookOpen,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TrackCard } from '@/components/TrackCard'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Track, TrackStep, Lesson, LessonProgress } from '@/types/academy'

export default function TracksPage() {
  const { user, isFuncionario } = useAuth()
  const [tracks, setTracks] = useState<Track[]>([])
  const [trackSteps, setTrackSteps] = useState<Record<string, TrackStep[]>>({})
  const [allLessons, setAllLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<LessonProgress[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.title = 'Trilhas de Aprendizagem | Vancin Academy'
  }, [])

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        const [tList, cList] = await Promise.all([
          academyService.getTracks(),
          academyService.getCourses(),
        ])

        // Filtrar trilha de funcionários se o usuário não for funcionário
        const allowedTracks = tList.filter((t) => {
          if (t.slug === 'trilha-interna-vancin') {
            return isFuncionario
          }
          return true
        })
        setTracks(allowedTracks)

        // Steps
        const stepsMap: Record<string, TrackStep[]> = {}
        await Promise.all(
          allowedTracks.map(async (t) => {
            const steps = await academyService.getTrackSteps(t.id)
            stepsMap[t.id] = steps
          }),
        )
        setTrackSteps(stepsMap)

        // Lessons
        const lessonsNested = await Promise.all(
          cList.map((c) => academyService.getLessonsByCourse(c.id)),
        )
        setAllLessons(lessonsNested.flat())

        if (user) {
          const pList = await academyService.getUserProgress(user.id)
          setProgress(pList)
        }
      } catch (err) {
        console.error('Erro ao carregar trilhas:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user, isFuncionario])

  return (
    <div className="space-y-8 pb-16">
      {/* CABEÇALHO */}
      <div className="relative overflow-hidden rounded-3xl bg-ink text-white p-7 sm:p-9 shadow-lg space-y-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl"
        />
        <div className="relative flex items-center gap-2 text-gold-300 font-bold text-xs uppercase tracking-wider">
          <Compass className="h-4 w-4" /> Jornadas Guiadas
        </div>
        <h1 className="relative text-3xl font-black tracking-tight">Trilhas de Aprendizagem</h1>
        <p className="relative text-sm text-white/70 max-w-2xl leading-relaxed">
          Siga etapas estruturadas passo a passo para alcançar resultados concretos: onboarding de
          novos clientes, aceleração empresarial e formação continuada.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-muted animate-pulse border" />
          ))}
        </div>
      ) : (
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
      )}
    </div>
  )
}
