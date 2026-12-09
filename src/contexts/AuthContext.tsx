import React, { createContext, useContext, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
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
  ) => Promise<{ success: boolean; error?: string }>
  requestPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>
  requestVerification: (email: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(pb.authStore.token)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const syncAuth = () => {
    if (pb.authStore.isValid && pb.authStore.record) {
      const rec = pb.authStore.record
      const mappedUser: User = {
        id: rec.id,
        email: rec.email,
        name: rec.name || rec.email.split('@')[0],
        avatar: rec.avatar ? pb.files.getURL(rec, rec.avatar) : undefined,
        role: (rec.role as UserRole) || 'aluno',
        created: rec.created,
        updated: rec.updated,
      }
      setUser(mappedUser)
      setToken(pb.authStore.token)
    } else {
      setUser(null)
      setToken(null)
    }
  }

  useEffect(() => {
    syncAuth()
    setIsLoading(false)

    // Ouvir alterações na sessão PocketBase
    const unsubscribe = pb.authStore.onChange(() => {
      syncAuth()
    })

    return () => {
      unsubscribe()
    }
  }, [])

  const login = async (email: string, password: string) => {
    try {
      await pb.collection('users').authWithPassword(email.trim().toLowerCase(), password)
      syncAuth()
      return { success: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'E-mail ou senha incorretos.'
      return { success: false, error: message }
    }
  }

  const register = async (name: string, email: string, password: string) => {
    try {
      const cleanEmail = email.trim().toLowerCase()
      // Criar conta de aluno
      await pb.collection('users').create({
        name: name.trim(),
        email: cleanEmail,
        password,
        passwordConfirm: password,
        role: 'aluno',
      })

      // Fazer login imediatamente
      await pb.collection('users').authWithPassword(cleanEmail, password)
      syncAuth()

      // Tentar enviar e-mail de verificação se configurado
      try {
        await pb.collection('users').requestVerification(cleanEmail)
      } catch {
        // Ignora se o SMTP não estiver configurado
      }

      return { success: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Não foi possível cadastrar a conta.'
      return { success: false, error: message }
    }
  }

  const requestPasswordReset = async (email: string) => {
    try {
      await pb.collection('users').requestPasswordReset(email.trim().toLowerCase())
      return { success: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao solicitar recuperação de senha.'
      return { success: false, error: message }
    }
  }

  const requestVerification = async (email: string) => {
    try {
      await pb.collection('users').requestVerification(email.trim().toLowerCase())
      return { success: true }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Erro ao solicitar verificação de e-mail.'
      return { success: false, error: message }
    }
  }

  const logout = () => {
    pb.authStore.clear()
    setUser(null)
    setToken(null)
  }

  const refreshUser = async () => {
    if (pb.authStore.isValid && pb.authStore.record?.id) {
      try {
        await pb.collection('users').authRefresh()
        syncAuth()
      } catch {
        logout()
      }
    }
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
