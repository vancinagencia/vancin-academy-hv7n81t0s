import { useState, useRef, useEffect } from 'react'
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom'
import {
  Compass,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  User,
  LogIn,
  LogOut,
  Menu,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AuthModal } from '@/components/AuthModal'
import { useAuth } from '@/contexts/AuthContext'

export default function Layout() {
  const { user, isAdmin, isFuncionario, logout } = useAuth()
  const { resolvedTheme, setTheme } = useTheme()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)

  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    window.scrollTo({ top: 0, behavior: 'instant' })
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  const openAuth = (tab: 'login' | 'register') => {
    setAuthTab(tab)
    setAuthModalOpen(true)
    setMobileMenuOpen(false)
  }

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
  }

  return (
    <div className="min-h-dvh flex flex-col bg-background text-foreground">
      {/* SKIP LINK PARA ACESSIBILIDADE */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg focus:outline-none"
      >
        Pular para o conteúdo principal
      </a>

      {/* HEADER DE NAVEGAÇÃO */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* LOGO */}
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2.5 font-black text-xl tracking-tight text-foreground hover:opacity-90 transition-opacity"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                V
              </span>
              <div className="flex flex-col">
                <span className="leading-none text-base font-extrabold tracking-tight">VANCIN</span>
                <span className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
                  Academy
                </span>
              </div>
            </Link>

            {/* LINKS DESKTOP */}
            <nav
              aria-label="Navegação Principal"
              className="hidden md:flex items-center gap-1 text-sm font-medium"
            >
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-muted text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`
                }
              >
                Início
              </NavLink>

              <NavLink
                to="/trilhas"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-muted text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`
                }
              >
                <Compass className="h-4 w-4" /> Trilhas
              </NavLink>

              <NavLink
                to="/cursos"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-muted text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`
                }
              >
                <GraduationCap className="h-4 w-4" /> Cursos
              </NavLink>

              {/* AMBIENTE DO FUNCIONÁRIO (SÓ VISÍVEL SE FOR FUNCIONÁRIO OU ADMIN) */}
              {isFuncionario && (
                <NavLink
                  to="/funcionario"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 font-bold ${
                      isActive
                        ? 'bg-purple-600 text-white'
                        : 'text-purple-600 dark:text-purple-400 hover:bg-purple-500/10'
                    }`
                  }
                >
                  <ShieldCheck className="h-4 w-4" /> Ambiente do Funcionário
                </NavLink>
              )}

              {/* DASHBOARD ADMIN (SÓ VISÍVEL SE FOR ADMIN) */}
              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-rose-600 text-white font-semibold'
                        : 'text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
                    }`
                  }
                >
                  <LayoutDashboard className="h-4 w-4" /> Painel Vancin
                </NavLink>
              )}
            </nav>
          </div>

          {/* AÇÕES DIREITA */}
          <div className="flex items-center gap-2">
            {/* TEMA DARK/LIGHT */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'
              }
              className="h-9 w-9 text-muted-foreground hover:text-foreground"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            {/* SE USUÁRIO LOGADO */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 font-semibold text-xs h-9">
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                      {user.name.slice(0, 1).toUpperCase()}
                    </div>
                    <span className="max-w-[120px] truncate">{user.name.split(' ')[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 text-xs">
                  <DropdownMenuLabel>
                    <div className="font-bold text-foreground truncate">{user.name}</div>
                    <div className="text-[10px] text-muted-foreground truncate">{user.email}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/aluno" className="flex items-center gap-2 cursor-pointer">
                      <User className="h-4 w-4" /> Área do Aluno
                    </Link>
                  </DropdownMenuItem>
                  {isFuncionario && (
                    <DropdownMenuItem asChild>
                      <Link
                        to="/funcionario"
                        className="flex items-center gap-2 text-purple-600 font-semibold cursor-pointer"
                      >
                        <ShieldCheck className="h-4 w-4" /> Trilha Interna Vancin
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link
                        to="/admin"
                        className="flex items-center gap-2 text-rose-600 font-semibold cursor-pointer"
                      >
                        <LayoutDashboard className="h-4 w-4" /> Painel Admin
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={logout}
                    className="text-destructive flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" /> Sair da Conta
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              /* SE DESLOGADO */
              <div className="hidden sm:flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openAuth('login')}
                  className="text-xs font-semibold"
                >
                  Entrar
                </Button>
                <Button
                  size="sm"
                  onClick={() => openAuth('register')}
                  className="text-xs font-semibold"
                >
                  Cadastrar Aluno
                </Button>
              </div>
            )}

            {/* HAMBÚRGUER MOBILE */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden h-9 w-9"
                  aria-label="Abrir menu de navegação"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetHeader className="text-left pb-4 border-b">
                  <SheetTitle className="font-black text-lg">Vancin Academy</SheetTitle>
                </SheetHeader>

                <nav
                  aria-label="Navegação Mobile"
                  className="flex flex-col gap-2 pt-4 text-sm font-medium"
                >
                  <NavLink
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `p-2.5 rounded-lg ${isActive ? 'bg-muted text-foreground font-bold' : 'text-muted-foreground'}`
                    }
                  >
                    Início
                  </NavLink>

                  <NavLink
                    to="/trilhas"
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `p-2.5 rounded-lg flex items-center gap-2 ${isActive ? 'bg-muted text-foreground font-bold' : 'text-muted-foreground'}`
                    }
                  >
                    <Compass className="h-4 w-4" /> Trilhas de Aprendizagem
                  </NavLink>

                  <NavLink
                    to="/cursos"
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `p-2.5 rounded-lg flex items-center gap-2 ${isActive ? 'bg-muted text-foreground font-bold' : 'text-muted-foreground'}`
                    }
                  >
                    <GraduationCap className="h-4 w-4" /> Cursos e Módulos
                  </NavLink>

                  {user && (
                    <NavLink
                      to="/aluno"
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `p-2.5 rounded-lg flex items-center gap-2 ${isActive ? 'bg-muted text-foreground font-bold' : 'text-muted-foreground'}`
                      }
                    >
                      <User className="h-4 w-4" /> Minha Área do Aluno
                    </NavLink>
                  )}

                  {isFuncionario && (
                    <NavLink
                      to="/funcionario"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-2.5 rounded-lg flex items-center gap-2 text-purple-600 font-bold bg-purple-500/10"
                    >
                      <ShieldCheck className="h-4 w-4" /> Ambiente do Funcionário
                    </NavLink>
                  )}

                  {isAdmin && (
                    <NavLink
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-2.5 rounded-lg flex items-center gap-2 text-rose-600 font-bold bg-rose-500/10"
                    >
                      <LayoutDashboard className="h-4 w-4" /> Painel Administrativo
                    </NavLink>
                  )}

                  <div className="pt-6 border-t mt-4 space-y-2">
                    {user ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-xs text-destructive"
                        onClick={() => {
                          logout()
                          setMobileMenuOpen(false)
                        }}
                      >
                        Sair da Conta
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs"
                          onClick={() => openAuth('login')}
                        >
                          Entrar com E-mail
                        </Button>
                        <Button
                          size="sm"
                          className="w-full text-xs"
                          onClick={() => openAuth('register')}
                        >
                          Criar Conta de Aluno
                        </Button>
                      </>
                    )}
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 focus:outline-none"
      >
        <Outlet />
      </main>

      {/* RODAPÉ */}
      <footer className="border-t bg-card/60 text-muted-foreground text-xs py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-foreground">Vancin Academy</span>
            <span>• Ecossistema Vancin de Marketing & Estratégia</span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <Link to="/cursos" className="hover:text-foreground">
              Cursos
            </Link>
            <Link to="/trilhas" className="hover:text-foreground">
              Trilhas
            </Link>
            {isFuncionario && (
              <Link to="/funcionario" className="text-purple-600 hover:underline font-semibold">
                Área Interna
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin" className="text-rose-600 hover:underline font-semibold">
                Painel Vancin
              </Link>
            )}
          </div>
        </div>
      </footer>

      {/* MODAL DE AUTENTICAÇÃO */}
      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} initialTab={authTab} />
    </div>
  )
}
