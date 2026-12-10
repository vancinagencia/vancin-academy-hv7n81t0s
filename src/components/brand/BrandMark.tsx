import { useId } from 'react'
import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
  /** Texto alternativo; omita quando o símbolo for decorativo. */
  title?: string
}

/** Símbolo "V" dourado da Vancin Academy (vetor, escala sem perder qualidade). */
export function BrandMark({ className, title }: BrandMarkProps) {
  const id = useId().replace(/:/g, '')
  return (
    <svg
      viewBox="0 0 64 56"
      className={cn('h-10 w-10', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3dc93" />
          <stop offset="0.5" stopColor="#d2a93f" />
          <stop offset="1" stopColor="#8a6a1e" />
        </linearGradient>
        <linearGradient id={`${id}-b`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9c96a" />
          <stop offset="1" stopColor="#a9851f" />
        </linearGradient>
      </defs>
      {/* braço esquerdo */}
      <path d="M2 2h15.5L36 43.5 28.2 54Z" fill={`url(#${id}-a)`} />
      {/* braço direito, mais fino, com recorte que dá o efeito facetado */}
      <path d="M62 2H50.5L31.6 47.2 36 54Z" fill={`url(#${id}-b)`} />
      <path d="M50.5 2h5.2L36 54l-1.6-2.2Z" fill="#fff3c9" opacity="0.35" />
    </svg>
  )
}

/** Símbolo + nome, usado na lateral e no menu mobile. */
export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark className={compact ? 'h-8 w-9' : 'h-10 w-11'} />
      <span className="flex flex-col leading-[0.95]">
        <span
          className={cn(
            'font-extrabold tracking-tight text-white',
            compact ? 'text-base' : 'text-xl',
          )}
        >
          Vancin
        </span>
        <span
          className={cn(
            'font-medium tracking-tight text-white/90',
            compact ? 'text-base' : 'text-xl',
          )}
        >
          Academy
        </span>
      </span>
    </span>
  )
}
