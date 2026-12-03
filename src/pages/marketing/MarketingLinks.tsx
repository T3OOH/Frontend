import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { CrmPage, Field, Panel } from '@/components/app/ui';
import { crmBtn, crmInput } from '@/components/app/tokens';
import { CustomSelect } from '@/components/CustomSelect';

const SITE = 'https://t3led.com.br';

/** Páginas boas para receber campanha (todas públicas e com tags). */
const PAGES = [
    ['/', 'Início'], ['/mapa', 'Mapa de painéis (orçamento)'], ['/servicos', 'Catálogo de painéis'], ['/solution', 'T3 Solution (venda de painéis)'],
    ['/contato', 'Contato'], ['/sobre', 'Sobre a T3'], ['outra', 'Outra página…'],
] as const;

/** Origens no mesmo vocabulário do painel de tráfego (aparecem com o nome certo nos relatórios). */
const SOURCES = [
    ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['google', 'Google'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'],
    ['linkedin', 'LinkedIn'], ['whatsapp', 'WhatsApp'], ['email', 'E-mail'], ['outra', 'Outra…'],
] as const;

const MEDIUMS = [
    ['cpc', 'Anúncio pago (cpc)'], ['social', 'Post orgânico em rede social'], ['email', 'E-mail marketing'],
    ['display', 'Banner / rede de display'], ['video', 'Vídeo'], ['referencia', 'Link em outro site / parceiro'], ['impresso', 'QR code em material impresso'],
] as const;

/** Padrão dos nomes: minúsculas, sem acento, palavras separadas por hífen. */
const slug = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function useCopy() {
    const [copied, setCopied] = useState<string | null>(null);
    const copy = async (key: string, text: string) => {
        try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 1800); } catch { /* sem permissão de área de transferência */ }
    };
    return { copied, copy };
}

function CopyLine({ id, text, copied, onCopy }: { id: string; text: string; copied: string | null; onCopy: (id: string, text: string) => void }) {
    return (
        <div className="flex flex-col gap-2 sm:flex-row">
            <code className="min-w-0 flex-1 break-all border border-brand-border bg-brand-background px-3.5 py-2.5 font-mono text-xs text-brand-text">{text}</code>
            <button type="button" onClick={() => onCopy(id, text)} className={crmBtn.secondary}>
                {copied === id ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />} {copied === id ? 'Copiado' : 'Copiar'}
            </button>
        </div>
    );
}

/** Modelos para colar nas plataformas de anúncio (preenchem a campanha e o anúncio sozinhos). */
const TEMPLATES = [
    {
        id: 'meta', title: 'Meta Ads (Facebook e Instagram)', where: 'Anúncio > Destino > Parâmetros de URL',
        text: 'utm_source={{site_source_name}}&utm_medium=cpc&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&utm_term={{adset.name}}',
        note: 'O site entende fb, ig, an e msg como Facebook, Instagram, Audience Network e Messenger.',
    },
    {
        id: 'google', title: 'Google Ads', where: 'Configurações da conta > Sufixo do URL final (com a marcação automática ligada)',
        text: 'utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_content={creative}&utm_term={keyword}',
        note: 'O gclid da marcação automática também é reconhecido: a visita conta como "Google · anúncio" mesmo sem as UTMs.',
    },
    {
        id: 'tiktok', title: 'TikTok Ads', where: 'Anúncio > URL de destino > Adicionar parâmetros de URL',
        text: 'utm_source=tiktok&utm_medium=cpc&utm_campaign=__CAMPAIGN_NAME__&utm_content=__CID_NAME__&utm_term=__AID_NAME__',
        note: '',
    },
    {
        id: 'linkedin', title: 'LinkedIn Ads', where: 'Anúncio > URL de destino',
        text: 'utm_source=linkedin&utm_medium=cpc&utm_campaign={{CAMPAIGN_NAME}}&utm_content={{CREATIVE_ID}}',
        note: '',
    },
];

/** Gerador de links com UTM e modelos para as plataformas de anúncio. */
export function MarketingLinks() {
    const [page, setPage] = useState<string>('/mapa');
    const [customPath, setCustomPath] = useState('');
    const [source, setSource] = useState<string>('instagram');
    const [customSource, setCustomSource] = useState('');
    const [medium, setMedium] = useState<string>('cpc');
    const [campaign, setCampaign] = useState('');
    const [content, setContent] = useState('');
    const [term, setTerm] = useState('');
    const { copied, copy } = useCopy();

    const path = page === 'outra' ? `/${customPath.trim().replace(/^\/+/, '')}` : page;
    const src = source === 'outra' ? slug(customSource) : source;
    const params = new URLSearchParams();
    if (src) params.set('utm_source', src);
    params.set('utm_medium', medium);
    if (slug(campaign)) params.set('utm_campaign', slug(campaign));
    if (slug(content)) params.set('utm_content', slug(content));
    if (slug(term)) params.set('utm_term', slug(term));
    const url = `${SITE}${path}${path.includes('?') ? '&' : '?'}${params.toString()}`;
    const ready = Boolean(src && slug(campaign));

    return (
        <CrmPage eyebrow="Marketing" title="Links de campanha" description="Links com UTM para cada anúncio, post ou e-mail. As visitas e os leads aparecem em Tráfego e leads com o nome da campanha." wide>
            <div className="flex flex-col gap-6">
                <Panel title="Gerar link" bodyClassName="p-5">
                    <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <Field label="Página de destino" htmlFor="ml-page">
                                <CustomSelect id="ml-page" value={page} onChange={setPage} options={PAGES.map(([v, l]) => ({ value: v, label: l }))} />
                            </Field>
                            {page === 'outra' && (
                                <Field label="Endereço da página" htmlFor="ml-path" hint="Ex.: /mapa?q=goiania">
                                    <input id="ml-path" value={customPath} onChange={(e) => setCustomPath(e.target.value)} placeholder="/sobre" className={crmInput} maxLength={120} />
                                </Field>
                            )}
                            <Field label="Origem (utm_source)" htmlFor="ml-source">
                                <CustomSelect id="ml-source" value={source} onChange={setSource} options={SOURCES.map(([v, l]) => ({ value: v, label: l }))} />
                            </Field>
                            {source === 'outra' && (
                                <Field label="Nome da origem" htmlFor="ml-source-custom" hint="Ex.: revista-x, outdoor-t63">
                                    <input id="ml-source-custom" value={customSource} onChange={(e) => setCustomSource(e.target.value)} className={crmInput} maxLength={60} />
                                </Field>
                            )}
                            <Field label="Meio (utm_medium)" htmlFor="ml-medium">
                                <CustomSelect id="ml-medium" value={medium} onChange={setMedium} options={MEDIUMS.map(([v, l]) => ({ value: v, label: l }))} />
                            </Field>
                            <Field label="Campanha (utm_campaign)" htmlFor="ml-campaign" hint="Obrigatório. Ex.: black friday 2026">
                                <input id="ml-campaign" value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="black-friday-2026" className={crmInput} maxLength={80} />
                            </Field>
                            <Field label="Anúncio ou criativo (utm_content)" htmlFor="ml-content" hint="Opcional. Ex.: video-15s, carrossel-a">
                                <input id="ml-content" value={content} onChange={(e) => setContent(e.target.value)} className={crmInput} maxLength={80} />
                            </Field>
                            <Field label="Público ou palavra-chave (utm_term)" htmlFor="ml-term" hint="Opcional">
                                <input id="ml-term" value={term} onChange={(e) => setTerm(e.target.value)} className={crmInput} maxLength={80} />
                            </Field>
                        </div>
                        {ready ? (
                            <CopyLine id="link" text={url} copied={copied} onCopy={copy} />
                        ) : (
                            <p className="text-sm text-brand-muted">Preencha a origem e o nome da campanha para gerar o link.</p>
                        )}
                        <p className="text-xs text-brand-muted">Os nomes viram minúsculas, sem acento e com hífen, para a mesma campanha não aparecer duas vezes no relatório.</p>
                    </div>
                </Panel>

                <Panel title="Modelos para as plataformas de anúncio" bodyClassName="p-0">
                    <ul className="divide-y divide-brand-border">
                        {TEMPLATES.map((t) => (
                            <li key={t.id} className="flex flex-col gap-2 p-5">
                                <div>
                                    <p className="font-medium text-brand-text">{t.title}</p>
                                    <p className="text-xs text-brand-muted">Onde colar: {t.where}</p>
                                </div>
                                <CopyLine id={t.id} text={t.text} copied={copied} onCopy={copy} />
                                {t.note && <p className="text-xs text-brand-muted">{t.note}</p>}
                            </li>
                        ))}
                    </ul>
                </Panel>
            </div>
        </CrmPage>
    );
}
