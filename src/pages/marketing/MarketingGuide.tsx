import { Link } from 'react-router-dom';
import { CrmPage, Panel } from '@/components/app/ui';

/** Páginas públicas que recebem campanha e o que cada uma converte. */
const LANDINGS: [string, string, string][] = [
    ['/', 'Início', 'Apresentação da T3, painéis em destaque e atalhos para o mapa e o contato.'],
    ['/mapa', 'Mapa de painéis', 'Escolher painéis no mapa e pedir orçamento (generate_lead · orcamento_mapa). A página que mais converte.'],
    ['/servicos', 'Catálogo', 'Lista de painéis com fotos; pedido pelo catálogo exige conta (generate_lead · pedido).'],
    ['/solution', 'T3 Solution', 'Venda e instalação de painéis de LED (generate_lead · orcamento_solution).'],
    ['/contato', 'Contato', 'Formulário de contato e WhatsApp (generate_lead · contato, whatsapp_click).'],
    ['/sobre', 'Sobre', 'História, números e equipe da T3.'],
];

/** Guia da agência: o que dá para fazer sozinho, o que passa pela T3 e as regras do site. */
export function MarketingGuide() {
    return (
        <CrmPage eyebrow="Marketing" title="Guia da agência" description="Como a agência de tráfego trabalha no site da T3 LED sem mexer no código.">
            <div className="flex flex-col gap-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <Panel title="O que a agência faz por aqui" bodyClassName="p-5">
                        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-brand-muted">
                            <li>Acompanhar visitas, origens e campanhas em <Link to="/marketing" className="text-brand-text underline underline-offset-2">Tráfego e leads</Link> e exportar em CSV.</li>
                            <li>Ver toda interação do site em <Link to="/marketing/leads" className="text-brand-text underline underline-offset-2">Leads (planilha)</Link>: formulários, IA T3, orçamentos, pedidos, cadastros e cliques no WhatsApp, telefone e e-mail, com os dados de contato, e exportar para o Excel. Esses dados são da T3: use só para as campanhas dela e não guarde cópias além do necessário (LGPD).</li>
                            <li>Gerar links com UTM e copiar os modelos para Meta, Google, TikTok e LinkedIn em <Link to="/marketing/links" className="text-brand-text underline underline-offset-2">Links de campanha</Link>.</li>
                            <li>Instalar e ajustar pixels, tags e conversões no Google Tag Manager da T3, usando os eventos de <Link to="/marketing/tags" className="text-brand-text underline underline-offset-2">Tags e eventos</Link>.</li>
                        </ul>
                    </Panel>
                    <Panel title="O que passa pela T3" bodyClassName="p-5">
                        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-brand-muted">
                            <li>Textos, fotos, páginas novas e landing pages: a agência manda o briefing e a T3 publica.</li>
                            <li>Eventos novos no dataLayer ou mudança nos que existem.</li>
                            <li>Troca do contêiner do Google Tag Manager (só a gestão).</li>
                            <li>Contas de acesso: cada pessoa da agência tem o próprio login com o cargo Marketing. Para criar, a pessoa se cadastra no site e a gestão muda o cargo em Usuários.</li>
                        </ul>
                    </Panel>
                </div>

                <Panel title="Regras do site (LGPD e velocidade)" bodyClassName="p-5">
                    <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-brand-muted">
                        <li>Todo código de terceiros entra pelo Google Tag Manager. Nada de pixel colado em outro lugar.</li>
                        <li>Nenhuma tag envia nome, e-mail, telefone, CPF ou CNPJ, nem lê campos de formulário. Correspondência avançada (enhanced conversions) só com aprovação da T3.</li>
                        <li>Gravação de tela, mapas de calor e chats de terceiros só com aprovação da T3: eles podem capturar dados pessoais e deixar o site lento.</li>
                        <li>Tags em HTML personalizado não podem alterar a página (textos, botões, formulários).</li>
                        <li>O site precisa continuar rápido no celular. Se uma tag pesar, a T3 pode pausar o contêiner.</li>
                        <li>Orçamento de teste: avise o comercial da T3 para não ser atendido como cliente.</li>
                    </ol>
                </Panel>

                <Panel title="Páginas para campanha" bodyClassName="p-0">
                    <ul className="divide-y divide-brand-border">
                        {LANDINGS.map(([path, name, text]) => (
                            <li key={path} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:gap-4">
                                <a href={path} target="_blank" rel="noopener" className="w-40 shrink-0 font-mono text-xs text-brand-text hover:text-brand-neon">t3led.com.br{path === '/' ? '' : path}</a>
                                <p className="text-sm text-brand-muted"><span className="text-brand-text">{name}.</span> {text}</p>
                            </li>
                        ))}
                    </ul>
                </Panel>

                <Panel title="Antes de subir uma campanha" bodyClassName="p-5">
                    <ul className="flex flex-col gap-2 text-sm text-brand-muted">
                        {[
                            'Link gerado em Links de campanha (ou parâmetros de URL colados na plataforma).',
                            'Conversões criadas no GTM e testadas no modo Visualizar.',
                            'Orçamento de teste enviado e o comercial avisado.',
                            'Depois de 24 h, a campanha aparece em Tráfego e leads com o nome certo.',
                        ].map((t) => (
                            <li key={t} className="flex gap-2"><span aria-hidden="true" className="text-brand-neon">□</span> {t}</li>
                        ))}
                    </ul>
                </Panel>
            </div>
        </CrmPage>
    );
}
