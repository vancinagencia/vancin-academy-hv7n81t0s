import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import supabase from '@/lib/supabase/client'
import type { User, UserRole } from '@/types/academy'

interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  isAdmin: boolean
  isFuncionario: boolean
  isAluno: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string; needsConfirmation?: boolean }>
  requestPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>
  requestVerification: (email: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Traduz as mensagens mais comuns do Supabase Auth.
function translateAuthError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar.'
  if (m.includes('already registered')) return 'Já existe uma conta com este e-mail.'
  if (m.includes('password should be at least'))
    return 'A senha é muito curta. Use pelo menos 8 caracteres.'
  if (m.includes('rate limit')) return 'Muitas tentativas. Aguarde alguns minutos.'
  return message
}

async function loadProfile(session: Session): Promise<User> {
  const authUser = session.user
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle()
  const email = authUser.email ?? ''
  return {
    id: authUser.id,
    email,
    name: data?.name || (authUser.user_metadata?.name as string) || email.split('@')[0],
    avatar: data?.avatar || undefined,
    role: (data?.role as UserRole) || 'aluno',
    created: data?.created ?? authUser.created_at,
    updated: data?.updated ?? authUser.updated_at ?? authUser.created_at,
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const applySession = useCallback(async (session: Session | null) => {
    if (session) {
      setToken(session.access_token)
      setUser(await loadProfile(session))
    } else {
      setToken(null)
      setUser(null)
    }
  }, [])

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      await applySession(data.session)
      if (active) setIsLoading(false)
    })

    // Não chamar o Supabase dentro do callback (pode travar o cliente): adiar com setTimeout.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return
      setTimeout(() => {
        if (active) applySession(session)
      }, 0)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [applySession])

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (error) return { success: false, error: translateAuthError(error.message) }
    await applySession(data.session)
    return { success: true }
  }

  const register = async (name: string, email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: name.trim() }, emailRedirectTo: window.location.origin },
    })
    if (error) return { success: false, error: translateAuthError(error.message) }
    // Sem sessão = o projeto exige confirmação de e-mail antes do primeiro login.
    if (!data.session) return { success: true, needsConfirmation: true }
    await applySession(data.session)
    return { success: true }
  }

  const requestPasswordReset = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    })
    if (error) return { success: false, error: translateAuthError(error.message) }
    return { success: true }
  }

  const requestVerification = async (email: string) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
    })
    if (error) return { success: false, error: translateAuthError(error.message) }
    return { success: true }
  }

  const logout = () => {
    supabase.auth.signOut()
    setUser(null)
    setToken(null)
  }

  const refreshUser = async () => {
    const { data } = await supabase.auth.getSession()
    await applySession(data.session)
  }

  const role = user?.role || 'aluno'
  const isAdmin = role === 'admin'
  const isFuncionario = role === 'funcionario' || role === 'admin' // Admins também têm acesso ao ambiente de funcionários
  const isAluno = role === 'aluno'

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAdmin,
        isFuncionario,
        isAluno,
        login,
        register,
        requestPasswordReset,
        requestVerification,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider')
  }
  return context
}
