import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Briefcase, LayoutDashboard, LogOut, Megaphone, Menu, User as UserIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useAvatarClass } from '@/contexts/ThemeContext';
import { panelsService } from '@/services/panels.service';
import { abrirEscolha, solutionWhatsApp } from '@/lib/solutionContato';

const NAV_LINKS = [
    { name: 'Mapa de painéis', path: '/mapa' },
    { name: 'Catálogo', path: '/servicos' },
    { name: 'T3 Solution', path: '/solution' },
    { name: 'Sobre', path: '/sobre' },
    { name: 'Contato', path: '/contato' },
];

/**
 * Menu da T3 Solution (venda de painéis de LED), separado do menu da mídia OOH: pedido da T3 em
 * 2026-12-10 ("Mapa de painéis" remete à venda de mídia). Âncoras da própria página /solution.
 */
const SOLUTION_LINKS = [
    { name: 'Aplicações', path: '#aplicacoes' },
    { name: 'Solução completa', path: '#solucao-completa' },
    { name: 'Tecnologia', path: '#tecnologia' },
    { name: 'Projetos', path: '#projetos' },
    { name: 'Dúvidas', path: '#duvidas' },
];

const ROLE_LABEL: Record<string, string> = {
    ADMIN: 'Gestor',
    MANAGER: 'Gestor',
    COMERCIAL: 'Comercial',
    MARKETING: 'Marketing',
    USER: 'Cliente',
    COMPANY: 'Cliente',
};

const spring = { type: 'spring', stiffness: 260, damping: 28 } as const;

export function Header() {
    const [isOpen, setIsOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const userMenuRef = useRef<HTMLDivElement>(null);
    const { isAuthenticated, user, signOut } = useAuth();
    const role = user?.role as string | undefined;
    const avatarClass = useAvatarClass();
    // Header com degradê só no catálogo e no mapa (o mapa precisa de fundo: a página não rola)
    const gradientHeader = /^\/(servicos|mapa)(\/|$)/.test(location.pathname);
    const solution = location.pathname.startsWith('/solution');

    // Fundo sólido só depois de rolar: no topo o header deixa o hero respirar
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 12);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        setIsOpen(false);
        setIsUserMenuOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (!isOpen) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previous;
            document.removeEventListener('keydown', onKey);
        };
    }, [isOpen]);

    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setIsUserMenuOpen(false);
        };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, []);

    const accountLinks = [
        ...(role === 'ADMIN' || role === 'MANAGER' ? [{ label: 'Gestão T3', path: '/dashboard', icon: LayoutDashboard }] : []),
        ...(role === 'ADMIN' || role === 'MANAGER' || role === 'COMERCIAL' ? [{ label: 'CRM comercial', path: '/crm', icon: Briefcase }] : []),
        ...(role === 'ADMIN' || role === 'MANAGER' || role === 'MARKETING' ? [{ label: 'Painel de Marketing', path: '/marketing', icon: Megaphone }] : []),
        // Todo perfil de acesso tem a própria página: dados e aparência do site
        { label: 'Meu perfil', path: '/perfil', icon: UserIcon },
    ];
    const initial = user?.name?.trim().charAt(0).toUpperCase() ?? '';
    const prefetchMap = (path: string) => { if (path === '/mapa') panelsService.getMapMarkers().catch(() => {}); };

    return (
        <header
            className={cn(
                'fixed inset-x-0 top-0 z-[500] h-20 transition-colors duration-300',
                gradientHeader
                    // Catálogo e mapa: degradê preto (no mapa, sem rolagem, sempre sólido)
                    ? scrolled || isOpen || location.pathname.startsWith('/mapa')
                        ? 'border-b border-white/[0.08] bg-gradient-to-b from-ink-950 to-ink-900'
                        : 'border-b border-transparent bg-gradient-to-b from-ink-950/95 via-ink-950/60 to-transparent'
                    // Demais páginas: transparente no topo e preto ao rolar, sem linha embaixo
                    : scrolled || isOpen ? 'bg-ink-950' : 'bg-transparent'
            )}
        >
            <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-6 px-4 md:px-8">
                {/* O logo volta à tela de escolha entre T3 OOH e T3 Solution */}
                <Link
                    to="/"
                    onClick={(e) => { e.preventDefault(); setIsOpen(false); abrirEscolha(); }}
                    className="relative z-10 -m-1.5 shrink-0 p-1.5"
                    aria-label="T3 LED: escolher entre T3 OOH e T3 Solution"
                >
                    <img src="/t3-logo-160.webp" alt="" width={160} height={160} className="h-9 w-auto" />
                </Link>

                {solution ? (
                    <nav aria-label="T3 Solution" className="hidden items-center gap-1 lg:flex">
                        {SOLUTION_LINKS.map((link) => (
                            <a key={link.path} href={link.path} className="px-3 py-2 text-sm text-ink-400 transition-colors hover:text-ink-100">{link.name}</a>
                        ))}
                    </nav>
                ) : (
                <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">
                    {NAV_LINKS.map((link) => (
                        <NavLink
                            key={link.path}
                            to={link.path}
                            onMouseEnter={() => prefetchMap(link.path)}
                            className={({ isActive }) => cn(
                                'relative px-3 py-2 text-sm transition-colors',
                                isActive ? 'text-ink-100' : 'text-ink-400 hover:text-ink-100'
                            )}
                        >
                            {({ isActive }) => (
                                <>
                                    {link.name}
                                    {isActive && (
                                        <motion.span layoutId="nav-active" transition={spring} className="absolute inset-x-3 -bottom-px h-px bg-brand-neon" />
                                    )}
                                </>
                            )}
                        </NavLink>
                    ))}
                </nav>
                )}

                <div className="hidden items-center gap-2 lg:flex">
                    {!isAuthenticated ? (
                        <Link to="/login" className="px-3 py-2 text-sm text-ink-300 transition-colors hover:text-ink-100">
                            Entrar
                        </Link>
                    ) : (
                        <div className="relative" ref={userMenuRef}>
                            <button
                                onClick={() => setIsUserMenuOpen((v) => !v)}
                                aria-label="Menu da conta"
                                aria-expanded={isUserMenuOpen}
                                className="flex items-center gap-2.5 border border-white/10 py-1 pl-1 pr-3 text-sm text-ink-300 transition-colors hover:border-white/20 hover:text-ink-100"
                            >
                                <span className={cn('grid h-7 w-7 place-items-center font-mono text-xs font-semibold', avatarClass)}>{initial}</span>
                                <span className="max-w-[9rem] truncate">{user?.name?.split(' ')[0]}</span>
                            </button>
                            <AnimatePresence>
                                {isUserMenuOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 4 }}
                                        transition={spring}
                                        className="absolute right-0 top-[calc(100%+10px)] w-60 overflow-hidden border border-white/10 bg-ink-950 shadow-[0_16px_40px_rgba(0,0,0,0.5)]"
                                    >
                                        <div className="border-b border-white/[0.06] px-4 py-3">
                                            <p className="truncate text-sm font-medium text-ink-100">{user?.name}</p>
                                            <p className="text-xs text-ink-400">{ROLE_LABEL[role ?? ''] ?? ''}</p>
                                        </div>
                                        <div className="p-1.5">
                                            {accountLinks.map(({ label, path, icon: Icon }) => (
                                                <button
                                                    key={path}
                                                    onClick={() => navigate(path)}
                                                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-ink-300 hover:bg-white/[0.04] hover:text-ink-100"
                                                >
                                                    <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> {label}
                                                </button>
                                            ))}
                                            <button
                                                onClick={() => signOut()}
                                                className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-ink-400 hover:bg-white/[0.04] hover:text-ink-100"
                                            >
                                                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> Sair
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                    {solution ? (
                        <a
                            data-track="cabecalho_solution_whatsapp"
                            href="#falar"
                            onClick={(e) => { e.preventDefault(); window.open(solutionWhatsApp(), '_blank', 'noopener'); }}
                            className="inline-flex items-center gap-1.5 bg-brand-neon px-4 py-2.5 text-sm font-semibold text-ink-950 transition-transform hover:bg-brand-neonHover active:scale-[0.98]"
                        >
                            Falar com um atendente
                        </a>
                    ) : (
                    <Link
                        data-track="cabecalho_mapa"
                        to="/mapa"
                        onMouseEnter={() => prefetchMap('/mapa')}
                        className="inline-flex items-center gap-1.5 bg-brand-neon px-4 py-2.5 text-sm font-semibold text-ink-950 transition-transform hover:bg-brand-neonHover active:scale-[0.98]"
                    >
                        Solicitar orçamento
                    </Link>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setIsOpen((v) => !v)}
                    aria-label={isOpen ? 'Fechar menu' : 'Abrir menu'}
                    aria-expanded={isOpen}
                    aria-controls="menu-mobile"
                    className="relative z-10 -mr-2 grid h-11 w-11 place-items-center text-ink-100 lg:hidden"
                >
                    {isOpen ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
                </button>
            </div>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        id="menu-mobile"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-x-0 bottom-0 top-20 overflow-y-auto bg-ink-950 lg:hidden"
                    >
                        <nav aria-label="Principal" className="flex flex-col px-4 pt-4">
                            {solution && SOLUTION_LINKS.map((link) => (
                                <a key={link.path} href={link.path} onClick={() => setIsOpen(false)} className="flex items-center justify-between border-b border-white/[0.06] py-4 text-2xl tracking-tight text-ink-300">
                                    {link.name}
                                    <ArrowRight className="h-5 w-5 text-ink-500" strokeWidth={1.5} aria-hidden="true" />
                                </a>
                            ))}
                            {!solution && [{ name: 'Início', path: '/' }, ...NAV_LINKS].map((link, i) => (
                                <motion.div
                                    key={link.path}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ ...spring, delay: i * 0.035 }}
                                >
                                    <NavLink
                                        to={link.path}
                                        end={link.path === '/'}
                                        className={({ isActive }) => cn(
                                            'flex items-center justify-between border-b border-white/[0.06] py-4 text-2xl tracking-tight',
                                            isActive ? 'text-ink-100' : 'text-ink-400'
                                        )}
                                    >
                                        {link.name}
                                        <ArrowRight className="h-5 w-5 text-ink-500" strokeWidth={1.5} aria-hidden="true" />
                                    </NavLink>
                                </motion.div>
                            ))}
                        </nav>

                        <div className="flex flex-col gap-3 px-4 py-8">
                            {solution ? (
                                <a data-track="menu_celular_solution_whatsapp" href="#falar" onClick={(e) => { e.preventDefault(); window.open(solutionWhatsApp(), '_blank', 'noopener'); }} className="bg-brand-neon px-5 py-3.5 text-center text-sm font-semibold text-ink-950 active:scale-[0.98]">
                                    Falar com um atendente
                                </a>
                            ) : (
                            <Link data-track="menu_celular_mapa" to="/mapa" className="bg-brand-neon px-5 py-3.5 text-center text-sm font-semibold text-ink-950 active:scale-[0.98]">
                                Solicitar orçamento
                            </Link>
                            )}
                            {!isAuthenticated ? (
                                <Link to="/login" className="border border-white/15 px-5 py-3.5 text-center text-sm font-medium text-ink-100">
                                    Entrar na minha conta
                                </Link>
                            ) : (
                                <>
                                    <p className="mt-2 text-sm text-ink-400">
                                        Conectado como <span className="text-ink-100">{user?.name}</span>
                                    </p>
                                    {accountLinks.map(({ label, path }) => (
                                        <Link key={path} to={path} className="border border-white/15 px-5 py-3.5 text-center text-sm font-medium text-ink-100">
                                            {label}
                                        </Link>
                                    ))}
                                    <button onClick={() => signOut()} className="py-2 text-sm text-ink-400">Sair</button>
                                </>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
}
