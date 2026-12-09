import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, LogIn, UserPlus, KeyRound, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'

const loginSchema = z.object({
  email: z.string().email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe sua senha.'),
})

const registerSchema = z.object({
  name: z.string().min(2, 'Informe seu nome completo.'),
  email: z.string().email('Informe um e-mail válido.'),
  password: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres.'),
})

const resetSchema = z.object({
  email: z.string().email('Informe um e-mail válido.'),
})

interface AuthModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab?: 'login' | 'register'
}

export function AuthModal({ open, onOpenChange, initialTab = 'login' }: AuthModalProps) {
  const { login, register, requestPasswordReset } = useAuth()
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'reset'>(initialTab)

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', password: '' },
  })

  const resetForm = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  })

  const onLogin = async (data: z.infer<typeof loginSchema>) => {
    const res = await login(data.email, data.password)
    if (res.success) {
      toast.success('Bem-vindo(a) à Vancin Academy!')
      onOpenChange(false)
      loginForm.reset()
    } else {
      toast.error(res.error || 'Falha ao autenticar.')
    }
  }

  const onRegister = async (data: z.infer<typeof registerSchema>) => {
    const res = await register(data.name, data.email, data.password)
    if (res.success) {
      toast.success('Conta de aluno criada com sucesso!')
      onOpenChange(false)
      registerForm.reset()
    } else {
      toast.error(res.error || 'Erro ao criar conta.')
    }
  }

  const onReset = async (data: z.infer<typeof resetSchema>) => {
    const res = await requestPasswordReset(data.email)
    if (res.success) {
      toast.success('E-mail de recuperação enviado! Verifique sua caixa de entrada.')
      setActiveTab('login')
      resetForm.reset()
    } else {
      toast.error(res.error || 'Erro ao solicitar redefinição.')
    }
  }

  // Preenchimento rápido para demonstração/avaliação
  const fillDemo = (email: string) => {
    loginForm.setValue('email', email)
    loginForm.setValue('password', 'Skip@Pass')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-sm">
              V
            </span>
            <span className="font-bold text-lg tracking-tight">Vancin Academy</span>
          </div>
          <DialogTitle>
            {activeTab === 'login' && 'Entrar na Plataforma'}
            {activeTab === 'register' && 'Cadastrar Nova Conta de Aluno'}
            {activeTab === 'reset' && 'Recuperar Senha'}
          </DialogTitle>
          <DialogDescription>
            {activeTab === 'login' &&
              'Acesse seus cursos, trilhas de aprendizagem e materiais de capacitação.'}
            {activeTab === 'register' &&
              'Crie sua conta para acompanhar seu progresso e interagir nas aulas.'}
            {activeTab === 'reset' &&
              'Informe seu e-mail para receber o link oficial de redefinição de senha.'}
          </DialogDescription>
        </DialogHeader>

        {activeTab !== 'reset' ? (
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'login' | 'register')}>
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="login" className="flex items-center gap-1.5">
                <LogIn className="h-4 w-4" /> Entrar
              </TabsTrigger>
              <TabsTrigger value="register" className="flex items-center gap-1.5">
                <UserPlus className="h-4 w-4" /> Criar Conta
              </TabsTrigger>
            </TabsList>

            {/* LOGIN */}
            <TabsContent value="login">
              <Form {...loginForm}>
                <form noValidate onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                  <FormField
                    control={loginForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>E-mail</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="seu@email.com"
                            autoComplete="username"
                            spellCheck={false}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={loginForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel>Senha</FormLabel>
                          <Button
                            type="button"
                            variant="link"
                            className="p-0 h-auto text-xs text-muted-foreground hover:text-foreground"
                            onClick={() => setActiveTab('reset')}
                          >
                            Esqueceu a senha?
                          </Button>
                        </div>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="••••••••"
                            autoComplete="current-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full font-semibold"
                    disabled={loginForm.formState.isSubmitting}
                  >
                    {loginForm.formState.isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Entrando...
                      </>
                    ) : (
                      'Entrar na Academy'
                    )}
                  </Button>

                  {/* Atalhos para testar os perfis solicitados no briefing */}
                  <div className="pt-3 border-t">
                    <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1 font-medium">
                      <Sparkles className="h-3.5 w-3.5 text-primary" /> Contas de teste rápidas
                      (senha Skip@Pass):
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 text-xs">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-[11px] h-7 px-2"
                        onClick={() => fillDemo('aluno@cliente.com.br')}
                      >
                        Aluno
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-[11px] h-7 px-2"
                        onClick={() => fillDemo('funcionario@vancin.com.br')}
                      >
                        Funcionário
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-[11px] h-7 px-2"
                        onClick={() => fillDemo('lucasvancin@hotmail.com')}
                      >
                        Admin
                      </Button>
                    </div>
                  </div>
                </form>
              </Form>
            </TabsContent>

            {/* CADASTRO */}
            <TabsContent value="register">
              <Form {...registerForm}>
                <form
                  noValidate
                  onSubmit={registerForm.handleSubmit(onRegister)}
                  className="space-y-4"
                >
                  <FormField
                    control={registerForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome Completo</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: João Silva" autoComplete="name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={registerForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>E-mail</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="joao@empresa.com.br"
                            autoComplete="username"
                            spellCheck={false}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={registerForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Criar Senha (mín. 8 caracteres)</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="••••••••"
                            autoComplete="new-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full font-semibold"
                    disabled={registerForm.formState.isSubmitting}
                  >
                    {registerForm.formState.isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Criando conta...
                      </>
                    ) : (
                      'Criar Minha Conta de Aluno'
                    )}
                  </Button>
                </form>
              </Form>
            </TabsContent>
          </Tabs>
        ) : (
          /* RECUPERAÇÃO DE SENHA */
          <Form {...resetForm}>
            <form noValidate onSubmit={resetForm.handleSubmit(onReset)} className="space-y-4">
              <FormField
                control={resetForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>E-mail cadastrado</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="seu@email.com"
                        autoComplete="email"
                        spellCheck={false}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-1/3"
                  onClick={() => setActiveTab('login')}
                >
                  Voltar
                </Button>
                <Button type="submit" className="w-2/3" disabled={resetForm.formState.isSubmitting}>
                  {resetForm.formState.isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...
                    </>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <KeyRound className="h-4 w-4" /> Enviar Link
                    </span>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  )
}
