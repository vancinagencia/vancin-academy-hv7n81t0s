/** ID de 11 caracteres do vídeo, ou null se o link não for do YouTube. */
export function getYouTubeId(url?: string | null): string | null {
  const embed = getYouTubeEmbedUrl(url)
  return embed ? embed.split('/embed/')[1] ?? null : null
}

export function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null
  try {
    const trimmed = url.trim()

    // 1. Caso já seja embed
    if (trimmed.includes('youtube.com/embed/')) {
      const match = trimmed.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]+)/)
      return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null
    }

    // 2. youtu.be/ID
    if (trimmed.includes('youtu.be/')) {
      const match = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]+)/)
      return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null
    }

    // 3. youtube.com/watch?v=ID
    if (trimmed.includes('youtube.com/watch')) {
      const parsed = new URL(trimmed)
      const id = parsed.searchParams.get('v')
      if (id) {
        return `https://www.youtube-nocookie.com/embed/${id}`
      }
    }

    // 4. youtube.com/shorts/ID
    if (trimmed.includes('youtube.com/shorts/')) {
      const match = trimmed.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]+)/)
      return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null
    }

    // 5. Caso tenha sido fornecido apenas o ID de 11 caracteres
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return `https://www.youtube-nocookie.com/embed/${trimmed}`
    }

    return null
  } catch {
    return null
  }
}
