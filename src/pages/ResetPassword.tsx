import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import supabase from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// Destino do link "Esqueci minha senha": o Supabase abre esta página já com uma
// sessão de recuperação, e aqui o usuário define a nova senha.
export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    document.title = 'Redefinir senha | Vancin Academy'
    supabase.auth.getSession().then(({ data }) => setReady(!!data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) setReady(true)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 8) return toast.error('A senha deve ter no mínimo 8 caracteres.')
    if (password !== confirm) return toast.error('As senhas não conferem.')
    setSaving(true)
    const { error } = await supabase.auth.updateUser({ password })
    setSaving(false)
    if (error) return toast.error(error.message)
    toast.success('Senha alterada com sucesso!')
    navigate('/')
  }

  return (
    <div className="max-w-md mx-auto py-12">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" /> Redefinir senha
          </CardTitle>
          <CardDescription>
            {ready
              ? 'Escolha uma nova senha para a sua conta.'
              : 'Abra esta página pelo link enviado ao seu e-mail. Se o link expirou, peça um novo em "Esqueci minha senha".'}
          </CardDescription>
        </CardHeader>
        {ready && (
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              <Input
                type="password"
                placeholder="Nova senha"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Input
                type="password"
                placeholder="Confirme a nova senha"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
              <Button type="submit" className="w-full" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Salvar nova senha
              </Button>
            </form>
          </CardContent>
        )}
      </Card>
    </div>
  )
}
