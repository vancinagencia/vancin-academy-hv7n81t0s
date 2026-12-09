import { useState, useRef, useEffect } from 'react'
import { Outlet, NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Compass,
  GraduationCap,
  Home,
  LayoutDashboard,
  ShieldCheck,
  User,
  LogOut,
  Menu,
  Search,
  Crown,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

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

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = search.trim()
    navigate(q ? `/cursos?q=${encodeURIComponent(q)}` : '/cursos')
    setMobileMenuOpen(false)
  }

  const roleLabel = isAdmin
    ? 'Administrador Vancin'
    : isFuncionario
      ? 'Colaborador Vancin'
      : user
        ? 'Aluno'
        : ''

  const navItems = [
    { to: '/', label: 'Início', icon: Home, end: true },
    { to: '/trilhas', label: 'Trilhas', icon: Compass, end: false },
    { to: '/cursos', label: 'Cursos', icon: GraduationCap, end: false },
  ]

  const renderNavLink = (
    to: string,
    label: string,
    Icon: typeof Compass,
    isActive: boolean,
    onClick?: () => void,
    end?: boolean,
  ) => (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${
        isActive
          ? 'bg-gradient-to-r from-gold-400 to-gold-500 text-ink shadow-[0_6px_20px_-6px_rgba(201,162,39,0.6)]'
          : 'text-sidebar-foreground/75 hover:text-sidebar-foreground hover:bg-sidebar-accent'
      }`}
    >
      <Icon
        className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-ink' : 'text-gold-400/80 group-hover:text-gold-300'}`}
      />
      <span className="truncate">{label}</span>
    </NavLink>
  )

  return (
    <div className="min-h-dvh flex bg-background text-foreground">
      {/* SKIP LINK PARA ACESSIBILIDADE */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg focus:outline-none"
      >
        Pular para o conteúdo principal
      </a>

      {/* SIDEBAR DESKTOP — ESCURA PREMIUM */}
      <aside
        aria-label="Navegação Principal"
        className="hidden lg:flex sticky top-0 h-dvh w-64 xl:w-72 shrink-0 flex-col bg-sidebar-background text-sidebar-foreground border-r border-sidebar-border"
      >
        {/* LOGO */}
        <div className="px-6 pt-7 pb-6">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-300 to-gold-600 text-ink font-black text-lg shadow-[0_4px_14px_-4px_rgba(201,162,39,0.7)]">
              V
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-lg font-extrabold tracking-tight text-white">Vancin</span>
              <span className="text-sm font-bold tracking-[0.2em] text-gold-400">Academy</span>
            </span>
          </Link>
        </div>

        {/* NAV */}
        <nav aria-label="Menu principal" className="flex-1 px-3.5 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => (
            <div key={item.to}>
              {renderNavLink(
                item.to,
                item.label,
                item.icon,
                item.end ? pathname === item.to : pathname.startsWith(item.to),
                undefined,
                item.end,
              )}
            </div>
          ))}

          {isFuncionario && (
            <>
              <div className="!mt-6 px-3.5 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-sidebar-foreground/40 border-t border-sidebar-border">
                Interno
              </div>
              {renderNavLink(
                '/funcionario',
                'Ambiente do Funcionário',
                ShieldCheck,
                pathname.startsWith('/funcionario'),
              )}
            </>
          )}

          {isAdmin && (
            <>
              <div className="!mt-6 px-3.5 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-sidebar-foreground/40 border-t border-sidebar-border">
                Gestão
              </div>
              {renderNavLink(
                '/admin',
                'Painel Vancin',
                LayoutDashboard,
                pathname.startsWith('/admin'),
              )}
            </>
          )}
        </nav>

        {/* RODAPÉ DA SIDEBAR — CARTÃO DOURADO LEVE */}
        <div className="p-4">
          <div className="rounded-2xl border border-gold-500/25 bg-gradient-to-br from-gold-500/12 via-transparent to-gold-500/8 p-4">
            <div className="flex items-center gap-2.5 mb-1.5">
              <Crown className="h-4 w-4 text-gold-400" />
              <span className="text-sm font-extrabold text-white">Vancin Academy</span>
            </div>
            <p className="text-[11px] leading-snug text-sidebar-foreground/65 mb-3">
              Educação aplicada para evoluir a gestão e os resultados da sua empresa.
            </p>
            <Button
              asChild
              size="sm"
              className="w-full h-8 text-xs font-bold bg-gradient-to-r from-gold-400 to-gold-500 text-ink hover:from-gold-300 hover:to-gold-400 border-none"
            >
              <Link to="/trilhas">Começar pela Trilha</Link>
            </Button>
          </div>
        </div>
      </aside>

      {/* COLUNA PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOPO — BUSCA LARGA + AVATAR */}
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85 border-b border-border/70">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 xl:px-10">
            {/* LOGO / MENU MOBILE */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden h-9 w-9 shrink-0"
                  aria-label="Abrir menu de navegação"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-72 p-0 bg-sidebar-background text-sidebar-foreground border-sidebar-border"
              >
                <SheetHeader className="text-left px-6 pt-7 pb-4 border-b border-sidebar-border">
                  <SheetTitle className="flex items-center gap-3 text-white">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-gold-300 to-gold-600 text-ink font-black">
                      V
                    </span>
                    <span className="flex flex-col leading-none">
                      <span className="text-base font-extrabold">Vancin</span>
                      <span className="text-xs font-bold tracking-[0.2em] text-gold-400">
                        ACADEMY
                      </span>
                    </span>
                  </SheetTitle>
                </SheetHeader>
                <nav aria-label="Navegação Mobile" className="flex flex-col gap-1.5 p-3.5">
                  {navItems.map((item) =>
                    renderNavLink(
                      item.to,
                      item.label,
                      item.icon,
                      item.end ? pathname === item.to : pathname.startsWith(item.to),
                      () => setMobileMenuOpen(false),
                      item.end,
                    ),
                  )}
                  {isFuncionario &&
                    renderNavLink(
                      '/funcionario',
                      'Ambiente do Funcionário',
                      ShieldCheck,
                      pathname.startsWith('/funcionario'),
                      () => setMobileMenuOpen(false),
                    )}
                  {isAdmin &&
                    renderNavLink(
                      '/admin',
                      'Painel Vancin',
                      LayoutDashboard,
                      pathname.startsWith('/admin'),
                      () => setMobileMenuOpen(false),
                    )}
                  {user && (
                    <div className="pt-4 mt-3 border-t border-sidebar-border">
                      {renderNavLink(
                        '/aluno',
                        'Minha Área do Aluno',
                        User,
                        pathname.startsWith('/aluno'),
                        () => setMobileMenuOpen(false),
                      )}
                    </div>
                  )}
                  <div className="pt-5 mt-2 border-t border-sidebar-border space-y-2">
                    {user ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-xs border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent"
                        onClick={() => {
                          logout()
                          setMobileMenuOpen(false)
                        }}
                      >
                        <LogOut className="mr-1.5 h-3.5 w-3.5" /> Sair da Conta
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent"
                          onClick={() => openAuth('login')}
                        >
                          Entrar com E-mail
                        </Button>
                        <Button
                          size="sm"
                          className="w-full text-xs font-bold bg-gradient-to-r from-gold-400 to-gold-500 text-ink hover:from-gold-300 hover:to-gold-400 border-none"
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

            {/* BUSCA GLOBAL */}
            <form role="search" onSubmit={submitSearch} className="flex-1 max-w-2xl">
              <label htmlFor="global-search" className="sr-only">
                Buscar cursos, trilhas ou conteúdos
              </label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="global-search"
                  name="global-search"
                  type="search"
                  placeholder="Buscar cursos, trilhas ou conteúdos..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 pr-4 h-10 text-sm rounded-full bg-card border-border/80 shadow-sm focus-visible:ring-gold-400"
                />
              </div>
            </form>

            {/* AÇÕES DIREITA */}
            <div className="ml-auto flex items-center gap-2">
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-2.5 rounded-full border border-border/70 bg-card py-1 pl-1 pr-2.5 shadow-sm hover:border-gold-400/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
                    >
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={`Avatar de ${user.name}`}
                          width={32}
                          height={32}
                          className="h-8 w-8 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-ink to-ink-soft text-gold-400 text-xs font-extrabold">
                          {user.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span className="hidden sm:flex flex-col items-start leading-tight">
                        <span className="text-xs font-bold text-foreground max-w-[130px] truncate">
                          {user.name}
                        </span>
                        <span className="text-[10px] font-semibold text-gold-600 dark:text-gold-400">
                          {roleLabel}
                        </span>
                      </span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60 text-xs">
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
                          className="flex items-center gap-2 font-semibold cursor-pointer text-gold-700 dark:text-gold-400"
                        >
                          <ShieldCheck className="h-4 w-4" /> Trilha Interna Vancin
                        </Link>
                      </DropdownMenuItem>
                    )}
                    {isAdmin && (
                      <DropdownMenuItem asChild>
                        <Link
                          to="/admin"
                          className="flex items-center gap-2 font-semibold cursor-pointer text-gold-700 dark:text-gold-400"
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
                    className="text-xs font-bold bg-gradient-to-r from-gold-400 to-gold-500 text-ink hover:from-gold-300 hover:to-gold-400 border-none"
                  >
                    Cadastrar Aluno
                  </Button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* CONTEÚDO PRINCIPAL */}
        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 xl:px-10 py-8 focus:outline-none"
        >
          <Outlet />
        </main>

        {/* RODAPÉ */}
        <footer className="border-t border-border/70 bg-card/50 text-muted-foreground text-xs py-6">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 xl:px-10 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-bold text-foreground">Vancin Academy</span>
              <span>• Ecossistema Vancin de Marketing & Estratégia</span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/cursos" className="hover:text-foreground">
                Cursos
              </Link>
              <Link to="/trilhas" className="hover:text-foreground">
                Trilhas
              </Link>
              {isFuncionario && (
                <Link to="/funcionario" className="font-semibold hover:text-foreground">
                  Área Interna
                </Link>
              )}
              {isAdmin && (
                <Link to="/admin" className="font-semibold hover:text-foreground">
                  Painel Vancin
                </Link>
              )}
            </div>
          </div>
        </footer>

        {/* MODAL DE AUTENTICAÇÃO */}
        <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} initialTab={authTab} />
      </div>
    </div>
  )
}
