import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, ExternalLink, GraduationCap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandMark } from '@/components/brand/BrandMark'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Certificate } from '@/types/academy'

const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })

export default function CertificatesPage() {
  const { user, isLoading } = useAuth()
  const [certs, setCerts] = useState<Certificate[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.title = 'Meus certificados | Vancin Academy'
  }, [])

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    academyService
      .getMyCertificates(user.id)
      .then(setCerts)
      .finally(() => setLoading(false))
  }, [user])

  if (!isLoading && !user) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-3">
        <Award className="h-10 w-10 text-gold-600 mx-auto" />
        <h1 className="text-2xl font-black tracking-tight">Certificados</h1>
        <p className="text-sm text-muted-foreground">
          Entre na sua conta para ver os certificados dos cursos que você concluiu.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
          <Award className="h-7 w-7 text-gold-600" /> Meus certificados
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          Ao concluir todas as aulas de um curso, seu certificado é emitido automaticamente. Cada um
          tem um código e um link público para conferência.
        </p>
      </header>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 rounded-2xl border bg-muted/50 animate-pulse" />
          ))}
        </div>
      ) : certs.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center space-y-3">
          <GraduationCap className="h-9 w-9 text-muted-foreground mx-auto" />
          <p className="font-bold">Você ainda não tem certificados</p>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Conclua todas as aulas de um curso e o certificado aparece aqui na hora.
          </p>
          <Button
            asChild
            className="rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-ink font-bold border-none hover:from-gold-300 hover:to-gold-400"
          >
            <Link to="/cursos">Explorar cursos</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {certs.map((c) => (
            <article
              key={c.id}
              className="relative overflow-hidden rounded-2xl border border-gold-500/30 bg-[radial-gradient(120%_100%_at_90%_0%,#3a2c0c_0%,#141210_45%,#0a0a0c_100%)] p-6 text-white shadow-md flex flex-col gap-3"
            >
              <BrandMark className="absolute -right-6 -bottom-8 h-36 w-auto opacity-15" />
              <span className="relative text-[10px] font-bold uppercase tracking-[0.2em] text-gold-300">
                Certificado de conclusão
              </span>
              <h2 className="relative text-lg font-extrabold leading-snug">
                {c.expand?.course?.title ?? 'Curso'}
              </h2>
              <p className="relative text-xs text-white/60">
                Emitido em {dateFmt.format(new Date(c.issued_at))} · Código {c.code}
              </p>
              <Button
                asChild
                size="sm"
                className="relative mt-auto w-fit rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-ink font-bold border-none hover:from-gold-300 hover:to-gold-400"
              >
                <a href={`/certificados/${c.code}`} target="_blank" rel="noreferrer">
                  Ver e imprimir <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
