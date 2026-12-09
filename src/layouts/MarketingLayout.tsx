import { BarChart3, BookOpen, Contact, Link2, Tags } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell, ShellNavItem } from './AppShell';

/** Menu do painel de Marketing: resultados, campanhas e ajuda. */
const NAV: ShellNavItem[] = [
    { group: 'Resultados', to: '/marketing', label: 'Tráfego e leads', short: 'Tráfego', icon: BarChart3, end: true },
    // Decisão do usuário em 2026-12-09: a agência vê a planilha de leads com os dados de contato
    { group: 'Resultados', to: '/marketing/leads', label: 'Leads (planilha)', short: 'Leads', icon: Contact },
    { group: 'Campanhas', to: '/marketing/links', label: 'Links de campanha', short: 'Links', icon: Link2 },
    { group: 'Campanhas', to: '/marketing/tags', label: 'Tags e eventos', short: 'Tags', icon: Tags },
    { group: 'Ajuda', to: '/marketing/guia', label: 'Guia da agência', short: 'Guia', icon: BookOpen },
];

/**
 * Painel de Marketing: área da agência de tráfego pago (cargo MARKETING), com a mesma casca da Gestão.
 * Vê os leads com dados de contato só na planilha (Leads); sem acesso ao CRM, aos pedidos ou ao cadastro de painéis.
 * ADMIN e MANAGER também entram (é por aqui que definem o contêiner do Google Tag Manager).
 */
export function MarketingLayout() {
    const { user } = useAuth();
    const gestao = user?.role === 'ADMIN' || user?.role === 'MANAGER';
    return <AppShell area="Marketing" nav={NAV} switchTo={gestao ? { to: '/dashboard', label: 'Ir para a Gestão' } : undefined} />;
}
