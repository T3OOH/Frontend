import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { installAnalytics, trackPageview } from '@/lib/analytics';
import { installTags, leavingToProtectedPage, loadTagsWhenIdle, trackPageview as trackTagsPageview } from '@/lib/tags';

installAnalytics();
installTags();

/**
 * Conta cada página vista do site público (as áreas internas ficam de fora) nas estatísticas próprias
 * e no dataLayer do Google Tag Manager da agência (só com "Aceitar todos").
 */
export function AnalyticsTracker() {
    const { pathname } = useLocation();
    useEffect(() => {
        // Login, senhas e áreas internas abrem sem o código de terceiros (a página recarrega se ele estava carregado)
        if (leavingToProtectedPage(pathname)) return;
        trackPageview(pathname);
        trackTagsPageview(pathname);
        loadTagsWhenIdle();
    }, [pathname]);
    return null;
}
