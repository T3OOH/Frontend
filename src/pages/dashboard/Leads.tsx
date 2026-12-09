import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import { api } from '@/lib/axios';
import { mediumName, sourceName } from '@/lib/leadSources';
import { downloadCsv } from '@/components/app/charts';
import { CrmPage, Badge, EmptyState, Skeleton } from '@/components/app/ui';
import { crmBtn, crmInput, formatBRL } from '@/components/app/tokens';
import { CustomSelect } from '@/components/CustomSelect';

type LeadKind = 'CONTACT' | 'QUOTE' | 'SOLUTION' | 'ORDER' | 'SIGNUP';

interface Lead {
    id: string; kind: LeadKind; kindLabel: string;
    name: string | null; email: string | null; phone: string | null; company: string | null; city: string | null;
    message: string | null; status: string | null; value: number | null; createdAt: string;
    source: string; medium: string | null; campaign: string | null; landingPage: string | null;
}

interface LeadsResponse { days: number; total: number; leads: Lead[] }

const PERIODS = [
    { value: '30', label: 'Últimos 30 dias' },
    { value: '90', label: 'Últimos 90 dias' },
    { value: '365', label: 'Último ano' },
    { value: '3650', label: 'Todo o período' },
];

const KINDS = [
    { value: '', label: 'Todos os tipos' },
    { value: 'CONTACT', label: 'Contatos' },
    { value: 'QUOTE', label: 'Orçamentos pelo mapa' },
    { value: 'SOLUTION', label: 'Orçamentos T3 Solution' },
    { value: 'ORDER', label: 'Pedidos pelo catálogo' },
    { value: 'SIGNUP', label: 'Cadastros' },
];

const STATUS_LABEL: Record<string, string> = {
    PENDING: 'Pendente', IN_PROGRESS: 'Em atendimento', RESOLVED: 'Resolvido',
    APPROVED: 'Aprovado', REJECTED: 'Recusado', COMPLETED: 'Concluído',
};

const COLUMNS = ['Data', 'Tipo', 'Nome', 'Telefone', 'E-mail', 'Empresa', 'Cidade', 'Mensagem / assunto', 'Situação', 'Valor', 'Origem', 'Campanha'];

const dateTime = (iso: string) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const digits = (s: string) => s.replace(/\D/g, '');
/** Link do WhatsApp: números do Brasil sem DDI ganham o 55. */
const waLink = (phone: string) => { const d = digits(phone); return `https://wa.me/${d.length <= 11 ? `55${d}` : d}`; };
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const statusName = (s: string | null) => (s ? STATUS_LABEL[s] ?? s : '');

function exportCsv(rows: Lead[]) {
    const head = ['Data', 'Tipo', 'Nome', 'Telefone', 'E-mail', 'Empresa', 'Cidade', 'Mensagem / assunto', 'Situação', 'Valor', 'Origem', 'Meio', 'Campanha', 'Página de entrada'];
    const data = rows.map((l) => [
        new Date(l.createdAt).toLocaleString('pt-BR'), l.kindLabel, l.name ?? '', l.phone ?? '', l.email ?? '', l.company ?? '', l.city ?? '',
        (l.message ?? '').replace(/\s+/g, ' ').trim(), statusName(l.status),
        l.value != null ? String(l.value).replace('.', ',') : '',
        sourceName(l.source), mediumName(l.medium), l.campaign ?? '', l.landingPage ?? '',
    ]);
    downloadCsv(`leads-t3-${new Date().toISOString().slice(0, 10)}.csv`, head, data);
}

/** Planilha de leads do site (contatos, orçamentos, pedidos e cadastros) com exportação para Excel. Só a gestão. */
export function Leads() {
    const [days, setDays] = useState('90');
    const [kind, setKind] = useState('');
    const [query, setQuery] = useState('');
    const [data, setData] = useState<LeadsResponse | null>(null);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

    const load = useCallback(async () => {
        setStatus('loading');
        try {
            const { data } = await api.get<LeadsResponse>('/analytics/leads', { params: { days } });
            setData(data);
            setStatus('ready');
        } catch {
            setStatus('error');
        }
    }, [days]);

    useEffect(() => { load(); }, [load]);

    const rows = useMemo(() => {
        if (!data) return [];
        const q = norm(query.trim());
        const qDigits = digits(query);
        return data.leads.filter((l) => {
            if (kind && l.kind !== kind) return false;
            if (!q) return true;
            const text = norm([l.name, l.email, l.company, l.city, l.message, l.campaign, sourceName(l.source)].filter(Boolean).join(' '));
            return text.includes(q) || (qDigits.length >= 3 && digits(l.phone ?? '').includes(qDigits));
        });
    }, [data, kind, query]);

    return (
        <CrmPage
            eyebrow="Gestão"
            title="Leads"
            description="Todos os contatos que chegaram pelo site, em formato de planilha. A exportação leva o que estiver filtrado na tela."
            wide
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={load} className={crmBtn.icon} aria-label="Atualizar"><RefreshCw className="h-4 w-4" /></button>
                    <button type="button" onClick={() => exportCsv(rows)} disabled={!rows.length} className={crmBtn.primary}>
                        <Download className="h-4 w-4" aria-hidden="true" /> Exportar planilha ({rows.length.toLocaleString('pt-BR')})
                    </button>
                </div>
            }
        >
            <div className="mb-4 grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_220px_220px]">
                <label className="relative block">
                    <span className="sr-only">Buscar lead</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" aria-hidden="true" />
                    <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome, telefone, e-mail, empresa…" className={`${crmInput} pl-9`} />
                </label>
                <CustomSelect id="leads-kind" value={kind} onChange={setKind} options={KINDS} />
                <CustomSelect id="leads-period" value={days} onChange={setDays} options={PERIODS} />
            </div>

            {status === 'error' && (
                <EmptyState title="Não foi possível carregar os leads" text="Confira a conexão e tente de novo." action={<button type="button" onClick={load} className={crmBtn.secondary}>Tentar de novo</button>} />
            )}

            {status === 'loading' && !data && <Skeleton className="h-96" />}

            {data && status !== 'error' && (
                <div className={`transition-opacity ${status === 'loading' ? 'opacity-60' : ''}`}>
                    <p className="mb-2 text-xs text-brand-muted">
                        {rows.length.toLocaleString('pt-BR')} de {data.total.toLocaleString('pt-BR')} leads
                        {data.total > data.leads.length && ` (mostrando os ${data.leads.length.toLocaleString('pt-BR')} mais recentes)`}
                    </p>
                    {rows.length === 0 ? (
                        <EmptyState title="Nenhum lead encontrado" text={query || kind ? 'Mude a busca ou o filtro.' : 'Nenhum lead chegou pelo site neste período.'} />
                    ) : (
                        <div className="max-h-[calc(100dvh-280px)] overflow-auto border border-brand-border">
                            <table className="w-full min-w-[1280px] border-collapse text-sm">
                                <thead className="sticky top-0 z-10 bg-brand-surface">
                                    <tr className="text-left text-xs text-brand-muted">
                                        {COLUMNS.map((h) => (
                                            <th key={h} scope="col" className="whitespace-nowrap border-b border-r border-brand-border px-3 py-2 font-normal last:border-r-0">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((l) => (
                                        <tr key={`${l.kind}-${l.id}`} className="align-top hover:bg-brand-background [&>td]:border-b [&>td]:border-r [&>td]:border-brand-border [&>td:last-child]:border-r-0">
                                            <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-brand-muted">{dateTime(l.createdAt)}</td>
                                            <td className="whitespace-nowrap px-3 py-2"><Badge tone={l.kind === 'CONTACT' || l.kind === 'SIGNUP' ? 'neutral' : 'accent'}>{l.kindLabel}</Badge></td>
                                            <td className="max-w-[200px] truncate px-3 py-2 text-brand-text" title={l.name ?? ''}>{l.name || '—'}</td>
                                            <td className="whitespace-nowrap px-3 py-2">
                                                {l.phone ? <a href={waLink(l.phone)} target="_blank" rel="noopener noreferrer" className="text-brand-text underline-offset-2 hover:underline" title="Abrir no WhatsApp">{l.phone}</a> : <span className="text-brand-muted">—</span>}
                                            </td>
                                            <td className="max-w-[220px] truncate px-3 py-2">
                                                {l.email ? <a href={`mailto:${l.email}`} className="text-brand-text underline-offset-2 hover:underline">{l.email}</a> : <span className="text-brand-muted">—</span>}
                                            </td>
                                            <td className="max-w-[180px] truncate px-3 py-2 text-brand-text" title={l.company ?? ''}>{l.company || '—'}</td>
                                            <td className="max-w-[160px] truncate px-3 py-2 text-brand-muted">{l.city || '—'}</td>
                                            <td className="max-w-[320px] px-3 py-2 text-brand-muted"><p className="line-clamp-2" title={l.message ?? ''}>{l.message || '—'}</p></td>
                                            <td className="whitespace-nowrap px-3 py-2 text-brand-muted">{statusName(l.status) || '—'}</td>
                                            <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-brand-text">{l.value != null ? formatBRL(l.value) : '—'}</td>
                                            <td className="whitespace-nowrap px-3 py-2">
                                                <span className={l.source === 'sem registro' ? 'text-brand-muted' : 'text-brand-text'}>{sourceName(l.source)}</span>
                                                {l.medium && <span className="block text-xs text-brand-muted">{mediumName(l.medium)}</span>}
                                            </td>
                                            <td className="max-w-[160px] truncate px-3 py-2 text-brand-muted">{l.campaign || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </CrmPage>
    );
}
