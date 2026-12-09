import { useState } from 'react'
import { Star, Send, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { academyService } from '@/services/academy'
import { useAuth } from '@/contexts/AuthContext'
import type { Review } from '@/types/academy'

interface LessonReviewsProps {
  lessonId: string
  reviews: Review[]
  userReview: Review | null
  onReviewSubmitted: () => void
}

export function LessonReviews({
  lessonId,
  reviews,
  userReview,
  onReviewSubmitted,
}: LessonReviewsProps) {
  const { user } = useAuth()
  const [rating, setRating] = useState<number>(userReview?.rating || 5)
  const [hoverRating, setHoverRating] = useState<number>(0)
  const [feedback, setFeedback] = useState<string>(userReview?.feedback || '')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Média de avaliações
  const totalReviews = reviews.length
  const averageRating =
    totalReviews > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews).toFixed(1)
      : null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      toast.error('Você precisa estar conectado para avaliar a aula.')
      return
    }

    if (rating < 1 || rating > 5) {
      toast.error('Selecione uma nota entre 1 e 5 estrelas.')
      return
    }

    setIsSubmitting(true)
    try {
      await academyService.submitReview(user.id, lessonId, rating, feedback)
      toast.success('Avaliação enviada com sucesso!')
      onReviewSubmitted()
    } catch {
      toast.error('Erro ao registrar avaliação. Tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="border-border/80">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle>
              <h3 className="text-lg font-bold">Avaliações da Aula</h3>
            </CardTitle>
            <CardDescription className="text-xs">
              Deixe sua nota e ajude os colegas a encontrarem os melhores conteúdos.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 bg-muted/60 px-3 py-1.5 rounded-lg w-fit">
            <div className="flex items-center text-amber-500">
              <Star className="h-5 w-5 fill-current" />
            </div>
            {averageRating ? (
              <div className="flex items-baseline gap-1">
                <span className="text-lg font-extrabold text-foreground">{averageRating}</span>
                <span className="text-xs text-muted-foreground">
                  / 5 ({totalReviews} {totalReviews === 1 ? 'avaliação' : 'avaliações'})
                </span>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">Seja o primeiro a avaliar</span>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Formulário de Avaliação */}
        {user ? (
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-xl bg-muted/30 border border-border space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label htmlFor="review-feedback" className="text-sm font-semibold text-foreground">
                {userReview ? 'Sua Avaliação Atual:' : 'Sua Nota para esta Aula:'}
              </label>

              <div
                className="flex items-center gap-1"
                role="radiogroup"
                aria-label="Nota de 1 a 5 estrelas"
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} de 5 estrelas`}
                    className="p-1 rounded hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        (hoverRating || rating) >= star
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-muted-foreground/40'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-sm font-bold text-foreground">
                  {hoverRating || rating} / 5
                </span>
              </div>
            </div>

            <Textarea
              id="review-feedback"
              placeholder="O que achou dos pontos abordados pelo instrutor? (Opcional)"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="resize-none text-sm min-h-[70px] bg-background"
            />

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="font-semibold text-xs"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> Enviando...
                  </>
                ) : (
                  <>
                    <Send className="mr-1.5 h-3.5 w-3.5" />
                    {userReview ? 'Atualizar Avaliação' : 'Enviar Avaliação'}
                  </>
                )}
              </Button>
            </div>
          </form>
        ) : (
          <div className="p-4 rounded-xl bg-muted/40 border text-center text-xs text-muted-foreground">
            Entre na sua conta para deixar sua nota e feedback nesta aula.
          </div>
        )}

        {/* Lista de Avaliações com Feedbacks */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Feedbacks dos alunos ({reviews.filter((r) => r.feedback).length})
          </h4>

          {reviews.filter((r) => r.feedback).length === 0 ? (
            <p className="text-xs text-muted-foreground italic">
              Nenhum feedback textual registrado ainda.
            </p>
          ) : (
            <div className="space-y-2.5">
              {reviews
                .filter((r) => r.feedback)
                .map((r) => (
                  <div key={r.id} className="p-3 rounded-lg border bg-card text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {r.expand?.user?.name || 'Aluno Vancin'}
                        </span>
                        <div className="flex items-center text-amber-400">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${i < r.rating ? 'fill-current' : 'text-muted-foreground/30'}`}
                            />
                          ))}
                        </div>
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(r.created).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {r.feedback}
                    </p>
                  </div>
                ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
