import { Clapperboard } from 'lucide-react'
import { getYouTubeEmbedUrl } from '@/lib/youtube'
import { BrandMark } from '@/components/brand/BrandMark'

interface VideoPlayerProps {
  url?: string | null
  title: string
}

export function VideoPlayer({ url, title }: VideoPlayerProps) {
  const embedUrl = getYouTubeEmbedUrl(url)

  if (!embedUrl) {
    const hasInvalidLink = !!url?.trim()
    return (
      <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-ink-line bg-[radial-gradient(120%_90%_at_80%_0%,#3a2c0c_0%,#141210_45%,#0a0a0c_100%)] flex flex-col items-center justify-center p-6 text-center">
        <BrandMark className="absolute -right-[6%] -bottom-[14%] h-[90%] w-auto opacity-10" />
        <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-gold-300 mb-3">
          <Clapperboard className="h-7 w-7" strokeWidth={1.6} />
        </span>
        <p className="relative font-extrabold text-white text-lg">
          {hasInvalidLink ? 'Vídeo indisponível' : 'Vídeo em breve'}
        </p>
        <p className="relative text-sm text-white/60 mt-1 max-w-md">
          {hasInvalidLink
            ? 'O link cadastrado para esta aula não é um vídeo do YouTube válido.'
            : 'Esta aula está sendo gravada. Enquanto isso, confira a descrição e os pontos abordados abaixo.'}
        </p>
      </div>
    )
  }

  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black shadow-lg border border-border">
      <iframe
        src={`${embedUrl}?rel=0&modestbranding=1`}
        title={`Vídeo da aula: ${title}`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        loading="eager"
        className="absolute top-0 left-0 w-full h-full border-0"
      />
    </div>
  )
}
