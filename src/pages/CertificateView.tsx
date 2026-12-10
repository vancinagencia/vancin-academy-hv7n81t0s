import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Copy, Loader2, Printer, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { BrandMark } from '@/components/brand/BrandMark'
import { academyService } from '@/services/academy'
import type { CertificateView } from '@/types/academy'

const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })

function formatWorkload(minutes: number) {
  if (minutes <= 0) return null
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} minutos`
  return m > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${h} ${h === 1 ? 'hora' : 'horas'}`
}

/** Certificado em página própria (sem menu), pronto para imprimir ou salvar em PDF. */
export default function CertificateViewPage() {
  const { code = '' } = useParams()
  const [cert, setCert] = useState<CertificateView | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    academyService
      .getCertificateByCode(code)
      .then((c) => {
        setCert(c)
        document.title = c
          ? `Certificado: ${c.course_title} | Vancin Academy`
          : 'Certificado não encontrado | Vancin Academy'
      })
      .finally(() => setLoading(false))
  }, [code])

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#f4f1ea]">
        <Loader2 className="h-6 w-6 animate-spin text-gold-600" />
      </div>
    )
  }

  if (!cert) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 bg-[#f4f1ea] p-6 text-center">
        <h1 className="text-2xl font-black">Certificado não encontrado</h1>
        <p className="text-sm text-muted-foreground max-w-md">
          Confira se o código <strong>{code}</strong> foi digitado corretamente.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Ir para a Vancin Academy</Link>
        </Button>
      </div>
    )
  }

  const workload = formatWorkload(cert.total_minutes)
  const verifyUrl = `${window.location.origin}/certificados/${cert.code}`

  return (
    <div className="min-h-dvh bg-[#f4f1ea] py-8 px-4 print:p-0 print:bg-white">
      {/* Barra de ações (some na impressão) */}
      <div className="max-w-5xl mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-muted-foreground flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-emerald-600" /> Certificado válido, emitido pela
          Vancin Academy
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(verifyUrl)
              toast.success('Link de conferência copiado!')
            }}
          >
            <Copy className="h-4 w-4" /> Copiar link
          </Button>
          <Button
            size="sm"
            onClick={() => window.print()}
            className="bg-gradient-to-r from-gold-400 to-gold-500 text-ink font-bold border-none hover:from-gold-300 hover:to-gold-400"
          >
            <Printer className="h-4 w-4" /> Imprimir ou salvar PDF
          </Button>
        </div>
      </div>

      {/* Certificado (proporção A4 deitado) */}
      <article className="certificate relative mx-auto max-w-5xl aspect-[297/210] overflow-hidden rounded-2xl bg-[radial-gradient(110%_90%_at_85%_0%,#3a2c0c_0%,#151311_42%,#0a0a0c_100%)] text-white shadow-2xl print:rounded-none print:shadow-none print:max-w-none print:w-full">
        <div className="absolute inset-[2.2%] rounded-xl border border-gold-400/40" />
        <div className="absolute inset-[3%] rounded-lg border border-gold-400/15" />
        <BrandMark className="absolute -right-[4%] -bottom-[10%] h-[75%] w-auto opacity-[0.09]" />

        <div className="relative h-full flex flex-col items-center justify-center text-center px-[9%] gap-[2.2%]">
          <div className="flex items-center gap-3">
            <BrandMark className="h-[clamp(28px,5vw,52px)] w-auto" />
            <span className="text-left leading-[0.95]">
              <span className="block font-extrabold text-[clamp(14px,2.2vw,24px)]">Vancin</span>
              <span className="block font-medium text-[clamp(14px,2.2vw,24px)] text-white/85">
                Academy
              </span>
            </span>
          </div>

          <p className="mt-[2%] text-[clamp(9px,1.2vw,13px)] font-bold uppercase tracking-[0.35em] text-gold-300">
            Certificado de conclusão
          </p>
          <p className="text-[clamp(10px,1.4vw,15px)] text-white/65">Certificamos que</p>
          <h1 className="font-black tracking-tight text-[clamp(22px,4.4vw,48px)] leading-tight bg-gradient-to-r from-gold-200 via-gold-300 to-gold-500 bg-clip-text text-transparent">
            {cert.student_name}
          </h1>
          <p className="text-[clamp(10px,1.4vw,15px)] text-white/75 max-w-3xl leading-relaxed">
            concluiu com êxito o curso{' '}
            <strong className="text-white font-extrabold">{cert.course_title}</strong>
            {workload ? `, com carga horária de ${workload}` : ''}, ministrado por {cert.instructor}
            {cert.instructor_role ? ` (${cert.instructor_role})` : ''}.
          </p>

          <div className="mt-[4%] w-full grid grid-cols-3 items-end text-[clamp(8px,1.05vw,12px)] text-white/60">
            <div className="text-left">
              <p className="font-semibold text-white/85">
                {dateFmt.format(new Date(cert.issued_at))}
              </p>
              <p>Data de emissão</p>
            </div>
            <div>
              <div className="mx-auto mb-1.5 h-px w-3/4 bg-gold-400/50" />
              <p className="font-semibold text-white/85">Vancin Academy</p>
              <p>Educação aplicada para empresas</p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-white/85">{cert.code}</p>
              <p className="break-all">Confira em {window.location.host}/certificados</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}
