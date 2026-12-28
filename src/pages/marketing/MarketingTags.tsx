import { FormEvent, useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CircleDashed, ExternalLink } from 'lucide-react';
import { api } from '@/lib/axios';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { MARKETING_EVENTS } from '@/lib/tags';
import { Badge, CrmPage, Field, Panel, Skeleton } from '@/components/app/ui';
import { crmBtn, crmInput } from '@/components/app/tokens';

const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/;

/** Páginas que nunca recebem tags de terceiros (mesma lista de lib/tags.ts). */
const PROTECTED = ['/login', '/cadastro', '/recuperar-senha', '/atualizar-senha', '/seguranca', '/perfil', '/dashboard', '/crm', '/marketing', '/reuniao', '/assinatura'];

/** O que configurar no GTM para cada ferramenta (sugestão; a agência decide). */
const RECIPES: { tool: string; items: [string, string][] }[] = [
    {
        tool: 'Google Analytics 4',
        items: [
            ['Página vista', 'Evento personalizado virtual_page_view → evento page_view do GA4 com page_location e page_title. Desligue "mudanças de página no histórico do navegador" na medição otimizada para não contar em dobro.'],
            ['Leads', 'generate_lead → evento generate_lead com lead_type, value e currency. Marque como evento principal (conversão).'],
            ['Comércio', 'view_item, add_to_cart, remove_from_cart e begin_checkout já vêm no formato de e-commerce do GA4 (items, value, currency).'],
        ],
    },
    {
        tool: 'Meta Pixel',
        items: [
            ['PageView', 'virtual_page_view'],
            ['Lead', 'generate_lead (value e currency quando houver; lead_id serve de event_id para não duplicar com a API de Conversões)'],
            ['CompleteRegistration', 'sign_up'],
            ['Contact', 'whatsapp_click e phone_click'],
            ['ViewContent / AddToCart / InitiateCheckout', 'view_item / add_to_cart / begin_checkout'],
        ],
    },
    {
        tool: 'Google Ads',
        items: [
            ['Conversão principal', 'generate_lead (use value e lead_id como ID da transação)'],
            ['Conversões secundárias', 'whatsapp_click, phone_click e sign_up'],
            ['Remarketing', 'view_item e add_to_cart com items[].item_id (id do painel)'],
        ],
    },
];

function ContainerCard() {
    const { user } = useAuth();
    const toast = useToast();
    const canEdit = user?.role === 'ADMIN' || user?.role === 'MANAGER';
    const [gtmId, setGtmId] = useState<string | null>(null);
    const [draft, setDraft] = useState('');
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        setStatus('loading');
        try {
            const { data } = await api.get<{ gtmId: string | null }>('/analytics/tags');
            setGtmId(data.gtmId);
            setDraft(data.gtmId ?? '');
            setStatus('ready');
        } catch {
            setStatus('error');
        }
    }, []);
    useEffect(() => { load(); }, [load]);

    const save = async (value: string | null) => {
        setSaving(true);
        try {
            const { data } = await api.put<{ gtmId: string | null }>('/analytics/tags', { gtmId: value });
            setGtmId(data.gtmId);
            setDraft(data.gtmId ?? '');
            toast.success(data.gtmId ? `Contêiner ${data.gtmId} ativo no site (em até 5 minutos).` : 'Contêiner removido do site.');
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
            toast.error(msg || 'Não foi possível salvar o contêiner.');
        } finally {
            setSaving(false);
        }
    };

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        const value = draft.trim().toUpperCase();
        if (!GTM_ID.test(value)) {
            toast.error('Use o ID do contêiner, no formato GTM-XXXXXXX.');
            return;
        }
        save(value);
    };

    if (status === 'loading') return <Skeleton className="h-24" />;
    if (status === 'error') return <p className="text-sm text-brand-muted">Não foi possível ler a configuração. <button type="button" onClick={load} className="underline">Tentar de novo</button></p>;

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
                {gtmId
                    ? <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" aria-hidden="true" />
                    : <CircleDashed className="h-6 w-6 shrink-0 text-brand-muted" aria-hidden="true" />}
                <div>
                    <p className="font-medium text-brand-text">{gtmId ? <>Contêiner ativo: <span className="font-mono">{gtmId}</span></> : 'Nenhum contêiner no site ainda'}</p>
                    <p className="text-sm text-brand-muted">
                        {gtmId
                            ? 'Carrega nas páginas públicas para quem clicou em "Aceitar todos" no aviso de cookies.'
                            : 'Os eventos já estão sendo preparados no dataLayer; falta só o contêiner do Google Tag Manager.'}
                    </p>
                </div>
            </div>
            {canEdit ? (
                <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <Field label="ID do contêiner do Google Tag Manager" htmlFor="gtm-id" hint="Formato GTM-XXXXXXX (aparece no topo do GTM)" className="flex-1">
                        <input id="gtm-id" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="GTM-AB12CD3" className={`${crmInput} font-mono uppercase`} maxLength={16} autoComplete="off" />
                    </Field>
                    <div className="flex gap-2">
                        <button type="submit" disabled={saving || draft.trim().toUpperCase() === (gtmId ?? '')} className={crmBtn.primary}>Salvar</button>
                        {gtmId && <button type="button" disabled={saving} onClick={() => save(null)} className={crmBtn.secondary}>Remover</button>}
                    </div>
                </form>
            ) : (
                <p className="border-l-2 border-brand-neon/60 pl-3 text-sm text-brand-muted">
                    Só a gestão da T3 troca o contêiner (ele roda código em todo o site). Envie o ID GTM-XXXXXXX para a gestão
                    e peça acesso de <strong>Publicação</strong> ao contêiner na conta do Google Tag Manager da T3.
                </p>
            )}
        </div>
    );
}

/** Tags e eventos: contêiner do GTM, regras de carregamento, catálogo do dataLayer e receitas por ferramenta. */
export function MarketingTags() {
    return (
        <CrmPage eyebrow="Marketing" title="Tags e eventos" description="Tudo o que a agência configura sem mexer no código do site: Google Tag Manager, eventos e conversões." wide>
            <div className="flex flex-col gap-6">
                <Panel title="Google Tag Manager" bodyClassName="p-5"><ContainerCard /></Panel>

                <Panel title="Quando as tags rodam" bodyClassName="p-5">
                    <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-brand-muted">
                        <li><strong className="text-brand-text">Só com consentimento:</strong> o GTM carrega depois que a pessoa clica em "Aceitar todos" no aviso de cookies (LGPD). O Consent Mode v2 já vai como concedido nesse momento.</li>
                        <li><strong className="text-brand-text">Tag do Google Ads já instalada:</strong> a <span className="font-mono text-xs">AW-10979251055</span> está no próprio site, então não crie outra "Tag do Google" para ela no GTM. Antes da escolha dos cookies ela roda em modo restrito (sem cookies); com "Aceitar todos", completa; para quem recusa, não carrega. As conversões continuam no GTM.</li>
                        <li><strong className="text-brand-text">Só nas páginas públicas.</strong> Nunca em: <span className="font-mono text-xs">{PROTECTED.join(', ')}</span>. Eventos que acontecem nelas (ex.: cadastro concluído) chegam na próxima página pública.</li>
                        <li><strong className="text-brand-text">Equipe logada não conta:</strong> gestão, comercial e marketing não carregam o GTM. Para testar, use uma janela anônima sem login.</li>
                        <li><strong className="text-brand-text">Sem dados pessoais:</strong> nenhum evento leva nome, e-mail, telefone ou documento. Não crie tags que leiam campos de formulário.</li>
                        <li><strong className="text-brand-text">Velocidade:</strong> o GTM carrega quando o navegador fica livre. Tags pesadas (gravação de tela, chat de terceiros) só com aprovação da T3.</li>
                    </ul>
                </Panel>

                <Panel title="Eventos no dataLayer" bodyClassName="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] text-sm">
                            <thead>
                                <tr className="border-b border-brand-border text-left text-xs text-brand-muted">
                                    <th className="px-5 py-3 font-normal">Evento</th>
                                    <th className="px-3 py-3 font-normal">Quando</th>
                                    <th className="px-5 py-3 font-normal">Parâmetros</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-brand-border">
                                {MARKETING_EVENTS.map((e) => (
                                    <tr key={e.event} className="align-top">
                                        <td className="whitespace-nowrap px-5 py-3">
                                            <span className="font-mono text-xs text-brand-text">{e.event}</span>
                                            {e.conversion && <span className="mt-1 block"><Badge tone="accent">Conversão</Badge></span>}
                                        </td>
                                        <td className="px-3 py-3 text-brand-muted">{e.when}</td>
                                        <td className="px-5 py-3 font-mono text-xs text-brand-muted">{e.params}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="border-t border-brand-border px-5 py-3 text-xs text-brand-muted">
                        Botões principais têm o atributo <span className="font-mono">data-track</span> (ex.: <span className="font-mono">home_hero_mapa</span>, <span className="font-mono">cabecalho_mapa</span>), que chega como <span className="font-mono">cta</span> no evento <span className="font-mono">cta_click</span>.
                        Precisa de um evento novo? Peça à T3 pelo Guia da agência.
                    </p>
                </Panel>

                <Panel title="Sugestão de configuração" bodyClassName="p-0">
                    <div className="grid grid-cols-1 divide-y divide-brand-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
                        {RECIPES.map((r) => (
                            <div key={r.tool} className="flex flex-col gap-3 p-5">
                                <p className="font-medium text-brand-text">{r.tool}</p>
                                <dl className="flex flex-col gap-2 text-sm">
                                    {r.items.map(([k, v]) => (
                                        <div key={k}>
                                            <dt className="text-brand-text">{k}</dt>
                                            <dd className="text-brand-muted">{v}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        ))}
                    </div>
                </Panel>

                <Panel title="Como testar" bodyClassName="p-5">
                    <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-brand-muted">
                        <li>No GTM, clique em <strong className="text-brand-text">Visualizar</strong> e informe <span className="font-mono">https://t3led.com.br</span>.</li>
                        <li>Na aba que abrir (sem login na T3), clique em <strong className="text-brand-text">Aceitar todos</strong> no aviso de cookies. Sem isso o contêiner não carrega.</li>
                        <li>Navegue, abra um painel no mapa, adicione à seleção e envie um orçamento de teste: os eventos aparecem no Tag Assistant.</li>
                        <li>Avise o comercial da T3 que o orçamento era teste, para não ser atendido.</li>
                    </ol>
                    <a href="https://tagassistant.google.com/" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm text-brand-neon hover:underline">
                        Abrir o Tag Assistant <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                </Panel>
            </div>
        </CrmPage>
    );
}
