import { useState } from 'react'
import { MessageSquare, Send, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Comment } from '@/types/academy'

interface LessonCommentsProps {
  lessonId: string
  comments: Comment[]
  onCommentAdded: () => void
}

export function LessonComments({ lessonId, comments, onCommentAdded }: LessonCommentsProps) {
  const { user, isAdmin } = useAuth()
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      toast.error('Você precisa estar conectado para comentar.')
      return
    }

    if (!content.trim()) {
      toast.error('Escreva uma dúvida ou comentário antes de enviar.')
      return
    }

    setIsSubmitting(true)
    try {
      await academyService.addComment(user.id, lessonId, content.trim())
      setContent('')
      toast.success('Comentário publicado com sucesso!')
      onCommentAdded()
    } catch {
      toast.error('Erro ao publicar comentário. Tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    try {
      await academyService.deleteComment(id)
      toast.success('Comentário removido.')
      onCommentAdded()
    } catch {
      toast.error('Erro ao excluir comentário.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <Card className="border-border/80">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <CardTitle>
            <h3 className="text-lg font-bold">Comentários e Dúvidas</h3>
          </CardTitle>
        </div>
        <CardDescription className="text-xs">
          Espaço aberto para trocar ideias, tirar dúvidas com a equipe Vancin e outros alunos.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Formulário de Novo Comentário */}
        {user ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <label htmlFor="new-comment" className="sr-only">
              Escreva seu comentário ou dúvida
            </label>
            <Textarea
              id="new-comment"
              placeholder="Compartilhe seu aprendizado ou pergunte sobre a aula..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="resize-none text-sm min-h-[85px] bg-background"
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || !content.trim()}
                className="font-semibold text-xs"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> Publicando...
                  </>
                ) : (
                  <>
                    <Send className="mr-1.5 h-3.5 w-3.5" /> Publicar Comentário
                  </>
                )}
              </Button>
            </div>
          </form>
        ) : (
          <div className="p-4 rounded-xl bg-muted/40 border text-center text-xs text-muted-foreground">
            Faça login com sua conta para participar da discussão desta aula.
          </div>
        )}

        {/* Lista de Comentários */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Comentários ({comments.length})
            </span>
          </div>

          {comments.length === 0 ? (
            <p className="text-xs text-muted-foreground italic py-3 text-center">
              Nenhum comentário por aqui ainda. Seja o primeiro a iniciar a conversa!
            </p>
          ) : (
            <div className="space-y-4">
              {comments.map((c) => {
                const authorName = c.expand?.user?.name || 'Aluno Vancin'
                const authorAvatar = c.expand?.user?.avatar
                const authorRole = c.expand?.user?.role
                const isAuthor = user?.id === c.user
                const canDelete = isAuthor || isAdmin

                return (
                  <div
                    key={c.id}
                    className="flex gap-3 text-xs p-3.5 rounded-xl bg-muted/20 border border-border/60"
                  >
                    <Avatar className="h-8 w-8 border">
                      <AvatarImage src={authorAvatar} alt={authorName} />
                      <AvatarFallback className="text-[11px] font-bold bg-primary/10 text-primary">
                        {authorName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-foreground">{authorName}</span>
                          {authorRole === 'admin' && (
                            <span className="bg-primary text-primary-foreground text-[10px] font-semibold px-1.5 py-0.2 rounded">
                              Equipe Vancin
                            </span>
                          )}
                          {authorRole === 'funcionario' && (
                            <span className="bg-purple-600 text-white text-[10px] font-semibold px-1.5 py-0.2 rounded">
                              Colaborador
                            </span>
                          )}
                          <span className="text-[10px] text-muted-foreground">
                            •{' '}
                            {new Date(c.created).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            aria-label="Excluir comentário"
                            disabled={deletingId === c.id}
                            onClick={() => handleDelete(c.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>

                      <p className="text-foreground/90 leading-relaxed whitespace-pre-wrap pt-0.5">
                        {c.content}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
