import {
  Briefcase,
  Compass,
  Landmark,
  Megaphone,
  PlayCircle,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { BrandMark } from './BrandMark'

const categoryIcons: Record<string, LucideIcon> = {
  Onboarding: Sparkles,
  Empreendedorismo: Rocket,
  Finanças: Landmark,
  'Recursos Humanos': Users,
  'Marketing e Vendas': Megaphone,
  Gestão: Briefcase,
  Trilha: Compass,
  Interno: ShieldCheck,
  Aula: PlayCircle,
}

interface BrandCoverProps {
  /** Categoria do curso, "Trilha", "Interno" ou "Aula": define o ícone. */
  kind: string
  /** Imagem real cadastrada; se existir, é usada no lugar da capa desenhada. */
  image?: string | null
  alt?: string
  /** Mostra o nome da categoria na capa (capas grandes). */
  label?: string
  className?: string
  iconClassName?: string
  /** Esconde o ícone central (quando outro elemento já ocupa o centro). */
  hideIcon?: boolean
}

/**
 * Capa no padrão da marca (preto profundo, brilho dourado e o "V" ao fundo),
 * para cursos, trilhas e aulas que ainda não têm imagem própria.
 */
export function BrandCover({
  kind,
  image,
  alt = '',
  label,
  className,
  iconClassName,
  hideIcon = false,
}: BrandCoverProps) {
  if (image) {
    return (
      <img
        src={image}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={cn('h-full w-full object-cover', className)}
      />
    )
  }

  const Icon = categoryIcons[kind] ?? Sparkles
  return (
    <div
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      className={cn(
        'relative h-full w-full overflow-hidden bg-[radial-gradient(120%_90%_at_85%_10%,#3a2c0c_0%,#141210_45%,#0a0a0c_100%)]',
        className,
      )}
    >
      {/* "V" grande ao fundo, como marca d'água */}
      <BrandMark className="absolute -right-[8%] -bottom-[18%] h-[95%] w-auto opacity-[0.14]" />
      {/* linhas finas douradas */}
      <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_55%,rgba(210,169,63,0.18)_56%,transparent_57%,transparent_70%,rgba(210,169,63,0.10)_71%,transparent_72%)]" />
      {!hideIcon && (
        <div className="absolute left-[8%] top-1/2 -translate-y-1/2 flex flex-col items-start gap-2">
          <span className="flex items-center justify-center rounded-2xl border border-gold-400/30 bg-gold-400/10 p-[0.6em] text-gold-300 shadow-[0_0_30px_-6px_rgba(210,169,63,0.55)]">
            <Icon className={cn('h-7 w-7', iconClassName)} strokeWidth={1.6} />
          </span>
          {label && (
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-200/80">
              {label}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
