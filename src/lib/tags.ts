import { api } from '@/lib/axios';
import { isStaffSession as isStaff } from '@/lib/session';

/**
 * Tags de marketing da agência de tráfego (Google Tag Manager) e a camada de dados (dataLayer) do site.
 *
 *  - O GTM só carrega com "Aceitar todos" no aviso de cookies (LGPD), nas páginas públicas e nunca para a equipe
 *    logada (gestão, comercial e marketing não inflam as campanhas).
 *  - A tag do Google Ads (GOOGLE_ADS_ID) carrega antes, em modo restrito (Consent Mode com tudo negado): sem cookie,
 *    sem o código do clique no anúncio, só o aviso da visita. É o que o Google Ads procura para reconhecer o site.
 *    "Aceitar todos" libera a medição completa; "Só o essencial" ou só estatísticas tira a tag da página.
 *  - O ID do contêiner vem da API (GET /analytics/tags) e é trocado no painel de Marketing, sem deploy.
 *  - Login, senhas, conta e áreas internas nunca rodam código de terceiros: se o GTM já estava na página e a pessoa
 *    vai para uma delas, a página recarrega sem ele. Eventos dessas páginas (ex.: cadastro concluído) esperam numa fila
 *    da aba e vão para o dataLayer na próxima página pública.
 *  - Eventos com nomes do GA4 (generate_lead, sign_up, add_to_cart...) e sem dados pessoais (nada de nome, e-mail
 *    ou telefone). Catálogo completo: painel de Marketing > Tags e eventos (MARKETING_EVENTS abaixo).
 */

declare global {
    interface Window { dataLayer?: unknown[] }
}

export const CONSENT_KEY = 't3-cookie-consent';
/**
 * Escolhas do aviso: "all" (estatística + anúncios), "stats" (só estatística própria), "essential".
 * "acknowledged" é o "Entendi" do aviso antigo (só estatística): essas pessoas veem o aviso novo uma vez.
 */
export type Consent = 'all' | 'stats' | 'acknowledged' | 'essential';

const PENDING_KEY = '@t3:tags-pendentes';
const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/;
/** Conta do Google Ads da T3. As conversões (lead e WhatsApp) ficam no GTM: aqui é só a tag base. */
const GOOGLE_ADS_ID = 'AW-10979251055';

/** Páginas sem nenhuma tag de terceiro: login, senhas, conta e áreas internas. */
export const SEM_TAGS = /^\/(login|cadastro|recuperar-senha|atualizar-senha|seguranca|dashboard|crm|marketing|reuniao|perfil|assinatura)(\/|$)/;

const safe = <T,>(fn: () => T, fallback: T): T => { try { return fn(); } catch { return fallback; } };

export const readConsent = () => safe(() => localStorage.getItem(CONSENT_KEY) as Consent | null, null);
export const adsAllowed = () => readConsent() === 'all';
const dl = () => (window.dataLayer = window.dataLayer || []);

/** Comando do Consent Mode (o GTM só reconhece o objeto `arguments`, não um array). */
function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    dl().push(arguments);
}

const consentState = (v: 'granted' | 'denied') => ({ ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });

let defaultSent = false;
/** Consent Mode v2: tudo negado por padrão (vem antes de qualquer outro comando) e sem o código do clique no anúncio. */
function sendConsentDefault() {
    if (defaultSent) return;
    defaultSent = true;
    gtag('consent', 'default', consentState('denied'));
    gtag('set', 'ads_data_redaction', true);
}

let consentSent = false;
/** Liberado só porque a pessoa aceitou. */
function sendConsent() {
    sendConsentDefault();
    if (consentSent) return;
    consentSent = true;
    gtag('set', 'ads_data_redaction', false);
    gtag('consent', 'update', consentState('granted'));
}

type Payload = Record<string, unknown> & { event: string };

const readQueue = () => safe(() => JSON.parse(sessionStorage.getItem(PENDING_KEY) || '[]') as Payload[], []);
function enqueue(p: Payload) {
    safe(() => sessionStorage.setItem(PENDING_KEY, JSON.stringify([...readQueue(), p].slice(-20))), undefined);
}
function flushQueue() {
    const pending = readQueue();
    safe(() => sessionStorage.removeItem(PENDING_KEY), undefined);
    for (const p of pending) dl().push(p);
}

let gtmLoaded = false;

/**
 * Evento para o dataLayer (o GTM decide o que fazer com ele).
 * Sem consentimento de anúncios ou com a equipe logada, nada acontece.
 */
export function trackEvent(event: string, params: Record<string, unknown> = {}) {
    if (typeof window === 'undefined' || !adsAllowed() || isStaff()) return;
    const payload: Payload = { event, ...params };
    // Página sem tags: guarda para a próxima página pública (o GTM não roda aqui)
    if (!gtmLoaded && SEM_TAGS.test(window.location.pathname)) return enqueue(payload);
    sendConsent();
    dl().push(payload);
}

let adsTagLoaded = false;
/**
 * Tag do Google Ads, só no site publicado. Vale para quem ainda não escolheu (modo restrito) e para quem aceitou;
 * quem recusou os anúncios fica sem ela.
 */
function loadAdsTag() {
    if (adsTagLoaded || !import.meta.env.PROD || isStaff() || SEM_TAGS.test(window.location.pathname)) return;
    const consent = readConsent();
    if (consent !== null && consent !== 'all') return;
    adsTagLoaded = true;
    if (consent === 'all') sendConsent();
    else sendConsentDefault();
    gtag('js', new Date());
    // Sem conversões otimizadas: a coleta automática de e-mail da conta não vale para o site (Política de Privacidade)
    gtag('config', GOOGLE_ADS_ID, { allow_enhanced_conversions: false });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`;
    document.head.appendChild(script);
}

let loading = false;
/** Carrega o contêiner do GTM se houver um configurado e tudo permitir. Pode ser chamada a cada página. */
export async function loadTags() {
    if (gtmLoaded || loading || typeof window === 'undefined') return;
    if (!adsAllowed() || isStaff() || SEM_TAGS.test(window.location.pathname)) return;
    loading = true;
    try {
        const { data } = await api.get<{ gtmId: string | null }>('/analytics/tags');
        const id = data?.gtmId;
        if (!id || !GTM_ID.test(id) || gtmLoaded) return;
        sendConsent();
        dl().push({ 'gtm.start': Date.now(), event: 'gtm.js' });
        flushQueue();
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
        document.head.appendChild(script);
        gtmLoaded = true;
    } catch {
        /* sem API ou bloqueador de anúncios: o site segue normal */
    } finally {
        loading = false;
    }
}

/** Espera a página terminar de abrir e o navegador ficar livre antes de carregar (não pesa na abertura). */
export function loadTagsWhenIdle() {
    if (typeof window === 'undefined' || (gtmLoaded && adsTagLoaded)) return;
    const run = () => { loadAdsTag(); void loadTags(); };
    const idle = () => {
        if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 4000 });
        else setTimeout(run, 2000);
    };
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });
}

/**
 * Antes de mostrar uma página sem tags: se o GTM ou a tag do Google Ads está carregada, recarrega a página para tirar o código de terceiros
 * (login e senhas nunca ficam expostos a ele). Devolve true quando vai recarregar.
 */
export function leavingToProtectedPage(path: string) {
    if (!(gtmLoaded || adsTagLoaded) || !SEM_TAGS.test(path)) return false;
    window.location.replace(path + window.location.search + window.location.hash);
    return true;
}

const pushPageview = (path: string) => trackEvent('virtual_page_view', {
    page_path: path,
    page_location: window.location.origin + path,
    page_title: document.title,
});

let lastPath = '';
/** Página vista no site (o site é de página única: o GTM não percebe a troca de página sozinho). */
export function trackPageview(path: string) {
    if (path === lastPath) return;
    lastPath = path;
    // Espera o título da página nova (react-helmet, depois do carregamento sob demanda), no máximo 1,5 s
    const before = document.title;
    let tries = 0;
    const wait = () => {
        if (path !== lastPath) return; // já mudou de página de novo
        if (document.title !== before || ++tries >= 15) pushPageview(path);
        else setTimeout(wait, 100);
    };
    setTimeout(wait, 100);
}

/** Cookies das ferramentas de anúncio e análise (Google, Meta) apagados quando a pessoa retira o consentimento. */
function clearAdCookies() {
    const names = document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^(_ga|_gid|_gat|_gcl|_fbp|_fbc|_uet|_clck|_clsk|_tt_|_ttp)/.test(n));
    const host = window.location.hostname;
    const domains = ['', host, `.${host}`, `.${host.split('.').slice(-3).join('.')}`];
    for (const name of names) for (const d of domains) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? `; domain=${d}` : ''}`;
    }
}

/** Grava a escolha do aviso de cookies e aplica na hora. Devolve true quando a página vai recarregar. */
export function saveConsent(value: Consent) {
    const before = readConsent();
    safe(() => localStorage.setItem(CONSENT_KEY, value), undefined);
    if (value === 'all') {
        // A tag do Google Ads já na página sai do modo restrito
        if (adsTagLoaded) sendConsent();
        // Conta a página em que a pessoa aceitou (antes do aceite nada foi para o GTM)
        if (before !== 'all') pushPageview(window.location.pathname);
        loadTagsWhenIdle();
        return false;
    }
    if (before === 'all') clearAdCookies();
    // Código de terceiros não sai da memória sozinho: recarrega a página sem ele
    if (!gtmLoaded && !adsTagLoaded) return false;
    gtag('consent', 'update', consentState('denied'));
    window.location.reload();
    return true;
}

// ============================ EVENTOS AUTOMÁTICOS ============================

const isWhatsApp = (href: string) => /(^|\/\/)(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//.test(href);
const ownHost = (host: string) => host === window.location.host || /(^|\.)t3led\.com\.br$/.test(host);

/** Tipo do lead pelo endereço da API que recebeu o formulário. */
const LEADS: [RegExp, string][] = [
    [/^\/contacts\/?$/, 'contato'],
    [/^\/crm\/deals\/checkout\/?$/, 'orcamento_mapa'],
    [/^\/crm\/deals\/solution\/?$/, 'orcamento_solution'],
    [/^\/orders\/?$/, 'pedido'],
    [/^\/assistente\/encaminhar\/?$/, 'ia_t3'],
];

const valueOf = (data: Record<string, unknown> | undefined) => {
    const quote = data?.quote as Record<string, unknown> | undefined;
    const v = Number(quote?.finalValue ?? data?.totalValue ?? data?.expectedValue ?? NaN);
    return Number.isFinite(v) && v > 0 ? { value: Math.round(v * 100) / 100, currency: 'BRL' } : {};
};

let installed = false;
/**
 * Liga uma vez: leads e cadastros enviados com sucesso, cliques em WhatsApp, telefone, e-mail, links externos,
 * downloads e botões marcados com `data-track`.
 */
export function installTags() {
    if (installed || typeof window === 'undefined') return;
    installed = true;
    // Uma vez por página, mesmo se o módulo for carregado de novo (recarga a quente no desenvolvimento)
    const w = window as Window & { __t3Tags?: boolean };
    if (w.__t3Tags) return;
    w.__t3Tags = true;

    // Envio concluído (resposta 2xx), nunca a tentativa
    api.interceptors.response.use((response) => {
        const { config, data } = response;
        if (config?.method === 'post') {
            const url = String(config.url ?? '').split('?')[0];
            const lead = LEADS.find(([re]) => re.test(url));
            if (lead) {
                const extra = lead[1] === 'ia_t3' ? { ia_destino: data?.destino ?? null } : {};
                trackEvent('generate_lead', { lead_type: lead[1], lead_id: data?.id ?? data?.protocolo ?? null, ...valueOf(data), ...extra });
            } else if (/^\/auth\/register\/?$/.test(url)) {
                trackEvent('sign_up', { method: 'email' });
            } else if (/^\/auth\/google\/?$/.test(url) && data?.created) {
                trackEvent('sign_up', { method: 'google' });
            }
        }
        return response;
    });

    document.addEventListener('click', (e) => {
        const target = e.target as HTMLElement | null;
        const marked = target?.closest?.('[data-track]') as HTMLElement | null;
        if (marked) {
            trackEvent('cta_click', { cta: marked.dataset.track, cta_text: (marked.textContent ?? '').trim().slice(0, 60) || null, page_path: window.location.pathname });
        }
        const link = target?.closest?.('a[href]') as HTMLAnchorElement | null;
        if (!link) return;
        const href = link.href;
        if (isWhatsApp(href)) return trackEvent('whatsapp_click', { page_path: window.location.pathname });
        if (href.startsWith('tel:')) return trackEvent('phone_click', { page_path: window.location.pathname });
        if (href.startsWith('mailto:')) return trackEvent('email_click', { page_path: window.location.pathname });
        const url = safe(() => new URL(href), null);
        if (!url) return;
        if (/\.(pdf|zip|msi|docx?|xlsx?|pptx?)$/i.test(url.pathname)) {
            trackEvent('file_download', { file_name: url.pathname.split('/').pop(), link_domain: url.host });
        } else if (/^https?:$/.test(url.protocol) && !ownHost(url.host)) {
            trackEvent('outbound_click', { link_domain: url.host.replace(/^www\./, ''), page_path: window.location.pathname });
        }
    }, true);

    // Botões que abrem o WhatsApp por window.open (ex.: "Falar com o consultor")
    const open = window.open.bind(window);
    window.open = (url?: string | URL, ...rest) => {
        if (url && isWhatsApp(String(url))) trackEvent('whatsapp_click', { page_path: window.location.pathname });
        return open(url, ...rest);
    };
}

// ============================ COMÉRCIO (painéis) ============================

interface PanelLike { id: string; name: string; city?: string; price?: number | string }
const item = (p: PanelLike) => ({ item_id: p.id, item_name: p.name, item_category: p.city ?? null, price: Number(p.price) || 0, quantity: 1 });

/** Painel colocado ou tirado da seleção (carrinho). */
export function trackCart(action: 'add' | 'remove', panel: PanelLike) {
    trackEvent(action === 'add' ? 'add_to_cart' : 'remove_from_cart', { currency: 'BRL', value: Number(panel.price) || 0, items: [item(panel)] });
}

/** Detalhe de um painel aberto (mapa ou catálogo). */
export function trackViewPanel(panel: PanelLike) {
    trackEvent('view_item', { currency: 'BRL', value: Number(panel.price) || 0, items: [item(panel)] });
}

/** Abriu o formulário de orçamento/pedido com os painéis escolhidos. */
export function trackBeginCheckout(panels: PanelLike[], origem: 'mapa' | 'catalogo') {
    trackEvent('begin_checkout', { checkout_origin: origem, currency: 'BRL', value: panels.reduce((s, p) => s + (Number(p.price) || 0), 0), items: panels.map(item) });
}

// ============================ CATÁLOGO PARA A AGÊNCIA ============================

export interface MarketingEvent {
    event: string;
    when: string;
    params: string;
    conversion?: boolean;
}

/** Eventos que o site envia ao dataLayer (mostrados no painel de Marketing > Tags e eventos). */
export const MARKETING_EVENTS: MarketingEvent[] = [
    { event: 'virtual_page_view', when: 'Cada página vista (o site troca de página sem recarregar).', params: 'page_path, page_location, page_title' },
    { event: 'generate_lead', when: 'Formulário enviado com sucesso: contato, orçamento pelo mapa, orçamento T3 Solution, pedido pelo catálogo ou encaminhamento pela IA T3.', params: 'lead_type (contato | orcamento_mapa | orcamento_solution | pedido | ia_t3), lead_id, value e currency (quando há valor), ia_destino', conversion: true },
    { event: 'sign_up', when: 'Conta criada (e-mail ou Google). Vai para o dataLayer na página pública seguinte.', params: 'method (email | google)', conversion: true },
    { event: 'whatsapp_click', when: 'Clique que abre o WhatsApp (link ou botão).', params: 'page_path', conversion: true },
    { event: 'phone_click', when: 'Clique em telefone (tel:).', params: 'page_path', conversion: true },
    { event: 'email_click', when: 'Clique em e-mail (mailto:).', params: 'page_path' },
    { event: 'view_item', when: 'Detalhe de um painel aberto no mapa.', params: 'items[] (item_id, item_name, item_category = cidade, price), value, currency' },
    { event: 'add_to_cart', when: 'Painel adicionado à seleção.', params: 'items[], value, currency' },
    { event: 'remove_from_cart', when: 'Painel tirado da seleção.', params: 'items[], value, currency' },
    { event: 'begin_checkout', when: 'Formulário de orçamento/pedido aberto com os painéis escolhidos.', params: 'checkout_origin (mapa | catalogo), items[], value, currency' },
    { event: 'cta_click', when: 'Clique num botão principal marcado no site (ex.: "Monte sua campanha").', params: 'cta, cta_text, page_path' },
    { event: 'outbound_click', when: 'Clique em link para outro site.', params: 'link_domain, page_path' },
    { event: 'file_download', when: 'Download de arquivo (PDF, planilha, instalador).', params: 'file_name, link_domain' },
];
