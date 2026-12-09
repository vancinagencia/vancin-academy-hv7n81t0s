import { getYouTubeEmbedUrl } from '@/lib/youtube'
import { AlertCircle } from 'lucide-react'

interface VideoPlayerProps {
  url: string
  title: string
}

export function VideoPlayer({ url, title }: VideoPlayerProps) {
  const embedUrl = getYouTubeEmbedUrl(url)

  if (!embedUrl) {
    return (
      <div className="w-full aspect-video rounded-xl bg-muted/60 border border-dashed flex flex-col items-center justify-center p-6 text-center text-muted-foreground">
        <AlertCircle className="h-10 w-10 text-muted-foreground/60 mb-2" />
        <p className="font-semibold text-foreground text-sm">Vídeo indisponível ou link inválido</p>
        <p className="text-xs text-muted-foreground mt-1 max-w-md">
          O link cadastrado para esta aula ({url}) não é um formato de vídeo do YouTube reconhecido.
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
