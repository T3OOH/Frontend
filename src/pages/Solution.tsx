import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Cable, Compass, GraduationCap, HardHat, Minus, MonitorPlay, Plus, Wrench } from 'lucide-react';

import { api } from '@/lib/axios';
import { Seo } from '@/components/Seo';
import type { LedScene } from '@/components/led/LedScreen';
import { CtaBand, btnOnOrange } from '@/components/CtaBand';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { solutionWhatsApp } from '@/lib/solutionContato';
import { btnDark, btnGhost, btnPrimary, eyebrow } from '@/lib/ui';

/*
 * Página da T3 Solution (venda e instalação de painéis de LED). Ajustes pedidos pela T3 em
 * 2026-12-10: menu próprio, textos das aplicações, solução completa em destaque, tecnologia,
 * dúvidas frequentes e contato direto pelo WhatsApp (o formulário de orçamento saiu da página).
 */

interface PortfolioItem { image: string; alt: string }

/**
 * Aplicações mostradas na página (só texto de vitrine; as opções do CRM ficam em lib/solution.ts).
 * "image": foto que aparece ao passar o mouse. A T3 vai mandar as fotos: grave em
 * public/solution/aplicacoes/ e preencha o caminho aqui.
 */
const SPACES: { title: string; text: string; image: string | null }[] = [
    { title: 'Residências', text: 'Piscina, áreas de lazer, salas de cinema, espaços gourmet.', image: null },
    { title: 'Renda extra', text: 'Rentabilize uma rua movimentada: receba para empresas anunciarem no seu painel.', image: null },
    { title: 'Empresas', text: 'Recepções, salas de reunião, painéis de indicadores e comunicação interna.', image: null },
    { title: 'Comércio', text: 'Vitrines e pontos de venda com promoções que mudam ao longo do dia.', image: null },
    { title: 'Empreendimentos', text: 'Lançamentos imobiliários, stands, decorados, empenas e grandes fachadas.', image: null },
    { title: 'Sob medida', text: 'Formatos fora do padrão, respeitando as medidas e as restrições da arquitetura.', image: null },
];

/** Solução completa: o diferencial da T3 Solution. */
const COMPLETE = [
    { icon: Compass, title: 'Engenharia e projeto', text: 'Estudo do local, dimensionamento da tela e projeto técnico.' },
    { icon: MonitorPlay, title: 'Painéis de LED', text: 'Fornecimento do painel indoor ou outdoor no pixel certo para o uso.' },
    { icon: HardHat, title: 'Estrutura metálica', text: 'Estrutura projetada e fabricada para o tamanho e o peso da tela.' },
    { icon: Cable, title: 'Fundação, quando necessária', text: 'Base e fixação para totens e painéis de rua.' },
    { icon: Wrench, title: 'Instalação e configuração', text: 'Montagem, ligação, calibração e configuração do conteúdo.' },
    { icon: GraduationCap, title: 'Treinamento e suporte', text: 'Sua equipe aprende a operar a tela e conta com o nosso suporte.' },
];

/** Tecnologia. A ficha técnica (datasheet) de cada modelo vem da T3; até lá, os conceitos. */
const TECH = [
    { label: 'Pixel pitch', value: 'Distância entre os LEDs, em milímetros (P2.5, P3.9, P5…). Quanto menor, mais nítida a imagem de perto; quanto maior, mais econômica a tela vista de longe.' },
    { label: 'Indoor', value: 'Pixel fino e alta taxa de atualização, para quem vê a tela de perto: salas, recepções, lojas e stands.' },
    { label: 'Outdoor', value: 'Brilho alto e gabinete vedado contra sol e chuva, para fachadas, totens e vias.' },
    { label: 'Modular', value: 'Gabinetes encaixáveis que montam telas em praticamente qualquer tamanho e formato.' },
    { label: 'Conteúdo', value: 'A tela recebe imagem de computador, player de mídia ou outras fontes de vídeo, com conteúdo trocado a distância.' },
];

const STEPS = [
    { title: 'Entendemos o espaço', text: 'Você conta onde a tela vai ficar e para que ela serve.' },
    { title: 'Desenhamos a solução', text: 'Definimos tamanho, pixel, estrutura e a especificação técnica.' },
    { title: 'Proposta', text: 'Você recebe o escopo e o investimento detalhados.' },
    { title: 'Entrega', text: 'Com a aprovação, cuidamos da estrutura, instalação, configuração e treinamento.' },
];

const FAQ = [
    { q: 'Quanto custa um painel de LED?', a: 'Depende do tamanho, do pixel pitch, de ser indoor ou outdoor e da estrutura necessária. Cada projeto recebe uma proposta com o escopo e o investimento detalhados: fale com um atendente com as medidas aproximadas e o local.' },
    { q: 'O painel pode ficar exposto ao sol e à chuva?', a: 'Sim, nos modelos outdoor: o brilho é alto para ficar legível ao sol e o gabinete é vedado contra a chuva. Para áreas cobertas, os modelos indoor oferecem imagem mais fina.' },
    { q: 'Qual a diferença entre P2.5, P3.9 e P5?', a: 'O número é a distância entre os LEDs em milímetros. P2.5 tem mais pontos e imagem mais nítida para quem vê de perto; P3.9 e P5 servem para distâncias maiores e custam menos por metro quadrado. Indicamos o pitch pela distância de quem vai olhar a tela.' },
    { q: 'A T3 entrega o painel instalado?', a: 'Sim. A T3 Solution faz o projeto, fornece o painel, a estrutura e, quando necessário, a fundação, instala, configura e treina a sua equipe, conforme o escopo contratado.' },
    { q: 'Posso ganhar dinheiro vendendo publicidade?', a: 'Sim. Um painel em rua movimentada pode ser alugado para empresas anunciarem. A T3 também opera a rede de mídia T3 OOH e conhece esse mercado: conte o local ao atendente.' },
    { q: 'Consigo transmitir futebol, filmes e outros conteúdos?', a: 'Sim. A tela exibe imagem de computador, player de mídia ou outras fontes de vídeo. Na proposta definimos o equipamento de acordo com o que você quer exibir.' },
    { q: 'Qual é o prazo de entrega?', a: 'O prazo depende do tamanho da tela, da estrutura e da disponibilidade do modelo, e vem definido na proposta.' },
];

const CTA_SCENES: LedScene[] = [
    { type: 'ticker', text: 'T3 SOLUTION  •  PAINÉIS DE LED SOB MEDIDA  •  PROJETO, INSTALAÇÃO E SUPORTE', hold: 12000 },
    { type: 'logo', hold: 2600 },
];

const spring = { type: 'spring', stiffness: 100, damping: 20 } as const;

/** Abre o WhatsApp do comercial (o clique é medido como clique no WhatsApp, ver lib/analytics). */
const falar = (texto?: string) => window.open(solutionWhatsApp(texto), '_blank', 'noopener');

export function Solution() {
    const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
    const [space, setSpace] = useState(0);
    const [open, setOpen] = useState<number | null>(0);

    useEffect(() => {
        const controller = new AbortController();
        api.get('/solution/portfolio', { signal: controller.signal })
            .then((res) => {
                const items = Array.isArray(res.data) ? res.data : [];
                setPortfolio(items.filter((i: { url?: string }) => i.url).map((i: { url: string; alt?: string }) => ({ image: i.url, alt: i.alt || 'Projeto da T3 Solution' })));
            })
            .catch(() => { /* sem portfólio, a seção some */ });
        return () => controller.abort();
    }, []);

    const spaceImage = SPACES[space]?.image;

    return (
        <>
            <Seo title="T3 Solution" description="Painéis de LED sob medida com solução completa: engenharia, painel, estrutura metálica, fundação, instalação, treinamento e suporte." path="/solution" />

            {/* ============================ HERO ============================ */}
            {/* O fundo da página é o vídeo da casa com o telão da T3 Solution (MainLayout) */}
            <section className="mx-auto flex max-w-[1400px] items-center px-4 pb-20 pt-12 md:px-8 lg:min-h-[calc(100dvh-5rem)] lg:pb-24">
                <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
                    <img src="/t3-solution-3d.webp" alt="T3 Solution" className="mb-10 h-auto w-56 md:w-72" />
                    <h1 className="text-[2.6rem] font-light uppercase leading-[0.95] tracking-tight text-ink-100 sm:text-6xl xl:text-7xl">
                        Telas de LED<br />do tamanho<br /><span className="text-brand-neon">do seu projeto.</span>
                    </h1>
                    <p className="mt-8 max-w-[48ch] text-base leading-relaxed text-ink-300 md:text-lg">
                        Do projeto à entrega: engenharia, painel, estrutura, instalação e suporte em um só lugar.
                    </p>
                    <div className="mt-10 flex flex-wrap gap-3">
                        <button type="button" data-track="solution_hero_whatsapp" onClick={() => falar()} className={btnPrimary}>
                            <WhatsAppIcon className="h-4 w-4" /> Falar com um atendente
                        </button>
                        <a href="#solucao-completa" className={btnGhost}>Solução completa</a>
                    </div>
                </motion.div>
            </section>

            {/* ============================ APLICAÇÕES ============================ */}
            <section id="aplicacoes" className="scroll-mt-20 border-t border-white/[0.08] bg-ink-950">
                <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-8 md:py-28">
                    <p className={`mb-4 ${eyebrow}`}>Aplicações</p>
                    <h2 className="mb-14 text-4xl font-light uppercase leading-[0.95] tracking-tight text-ink-100 md:text-6xl">Uma tela para<br />cada espaço</h2>
                    <div className={`grid grid-cols-1 gap-10 ${SPACES.some((s) => s.image) ? 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]' : ''}`}>
                        <ul className="grid grid-cols-1 border-t border-white/[0.08] md:grid-cols-2">
                            {SPACES.map((item, i) => (
                                <motion.li
                                    key={item.title}
                                    initial={{ opacity: 0, y: 16 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, margin: '-60px' }}
                                    transition={{ ...spring, delay: (i % 2) * 0.06 }}
                                    onMouseEnter={() => setSpace(i)}
                                    className={`group grid grid-cols-[3.5rem_1fr] gap-4 border-b border-white/[0.08] py-8 md:py-10 ${i % 2 === 1 ? 'md:border-l md:pl-10' : 'md:pr-10'}`}
                                >
                                    <span className={`font-mono text-sm transition-colors group-hover:text-brand-neon ${space === i && item.image ? 'text-brand-neon' : 'text-ink-500'}`}>0{i + 1}</span>
                                    <div>
                                        <h3 className="text-2xl font-medium uppercase tracking-tight text-ink-100 md:text-3xl">{item.title}</h3>
                                        <p className="mt-3 max-w-[48ch] leading-relaxed text-ink-400">{item.text}</p>
                                    </div>
                                </motion.li>
                            ))}
                        </ul>
                        {/* Foto da aplicação sob o mouse (aparece quando as fotos forem gravadas em SPACES) */}
                        {SPACES.some((s) => s.image) && (
                            <div className="relative hidden aspect-[4/5] overflow-hidden bg-ink-900 lg:block">
                                <AnimatePresence mode="wait">
                                    {spaceImage && (
                                        <motion.img key={spaceImage} src={spaceImage} alt={SPACES[space].title} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0 h-full w-full object-cover" />
                                    )}
                                </AnimatePresence>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* ============================ SOLUÇÃO COMPLETA ============================ */}
            <section id="solucao-completa" className="scroll-mt-20 bg-[#F4F1EC] text-ink-950">
                <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-8 md:py-28">
                    <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.25em] text-ink-500">Da concepção à entrega</p>
                    <h2 className="text-4xl font-light uppercase leading-[0.95] tracking-tight md:text-7xl">
                        Você idealiza.<br /><span className="text-brand-neon">Nós entregamos.</span>
                    </h2>
                    <p className="mt-6 max-w-[56ch] text-lg leading-relaxed text-ink-700">
                        Uma solução completa em painéis de LED, desenvolvida para o seu projeto. Você não precisa
                        contratar engenharia, serralheria, obra e instalação separadas: a T3 Solution cuida de tudo.
                    </p>
                    <ul className="mt-14 grid grid-cols-1 gap-px border border-ink-950/15 bg-ink-950/15 sm:grid-cols-2 lg:grid-cols-3">
                        {COMPLETE.map(({ icon: Icon, title, text }, i) => (
                            <motion.li
                                key={title}
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-60px' }}
                                transition={{ ...spring, delay: (i % 3) * 0.06 }}
                                className="bg-[#F4F1EC] p-8"
                            >
                                <Icon className="h-7 w-7 text-brand-neon" strokeWidth={1.5} aria-hidden="true" />
                                <h3 className="mt-6 text-xl font-medium uppercase tracking-tight">{title}</h3>
                                <p className="mt-2 leading-relaxed text-ink-700">{text}</p>
                            </motion.li>
                        ))}
                    </ul>
                    <div className="mt-10 flex flex-col gap-6 border-t border-ink-950/15 pt-8 md:flex-row md:items-center md:justify-between">
                        <p className="max-w-[56ch] text-ink-700">Tudo integrado em um único projeto, conforme o escopo contratado.</p>
                        <button type="button" data-track="solution_completa_whatsapp" onClick={() => falar('Olá! Quero um projeto completo de painel de LED com a T3 Solution.')} className={btnDark}>
                            Quero a solução completa <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                    </div>

                    <p className="mb-8 mt-20 font-mono text-[11px] uppercase tracking-[0.25em] text-ink-500">Como funciona</p>
                    <ol className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
                        {STEPS.map((step, i) => (
                            <li key={step.title} className={`border-t-2 pt-6 ${i === 0 ? 'border-brand-neon' : 'border-ink-950/20'}`}>
                                <span className="font-mono text-4xl font-light text-brand-neon">0{i + 1}</span>
                                <h3 className="mt-4 text-xl font-medium uppercase tracking-tight">{step.title}</h3>
                                <p className="mt-2 leading-relaxed text-ink-700">{step.text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* ============================ TECNOLOGIA ============================ */}
            <section id="tecnologia" className="scroll-mt-20 border-t border-white/[0.08] bg-ink-950">
                <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-14 px-4 py-20 md:px-8 md:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                    <div className="lg:sticky lg:top-28 lg:self-start">
                        <p className={`mb-4 ${eyebrow}`}>Tecnologia</p>
                        <h2 className="text-4xl font-light uppercase leading-[0.95] tracking-tight text-ink-100 md:text-6xl">O painel certo<br />para o ambiente</h2>
                        <p className="mt-6 max-w-[42ch] leading-relaxed text-ink-400">
                            A tela é configurada a partir da distância de quem vai olhar, da luz do lugar e da estrutura
                            disponível. Peça ao atendente a ficha técnica (datasheet) do modelo indicado para o seu projeto.
                        </p>
                    </div>
                    <dl className="border-t border-white/[0.08]">
                        {TECH.map((spec) => (
                            <div key={spec.label} className="grid grid-cols-1 gap-2 border-b border-white/[0.08] py-8 sm:grid-cols-[10rem_1fr] sm:gap-6">
                                <dt className="text-2xl font-medium uppercase tracking-tight text-ink-100">{spec.label}</dt>
                                <dd className="max-w-[52ch] leading-relaxed text-ink-400">{spec.value}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>

            {/* ============================ PROJETOS ENTREGUES ============================ */}
            {/* Fotos cadastradas na Gestão (T3 Solution → portfólio) */}
            {portfolio.length > 0 && (
                <section id="projetos" className="scroll-mt-20 border-t border-white/[0.08] bg-ink-950">
                    <div className="mx-auto max-w-[1400px] px-4 py-20 md:px-8 md:py-24">
                        <p className={`mb-4 ${eyebrow}`}>Portfólio</p>
                        <h2 className="mb-12 text-4xl font-light uppercase leading-none tracking-tight text-ink-100 md:text-6xl">Projetos entregues</h2>
                        <div className={`grid grid-cols-1 gap-2 ${portfolio.length > 1 ? 'md:grid-cols-[1.4fr_1fr]' : ''}`}>
                            {portfolio.slice(0, 7).map((item, i) => (
                                <motion.figure
                                    key={item.image}
                                    initial={{ opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, margin: '-60px' }}
                                    transition={{ ...spring, delay: i * 0.06 }}
                                    className={`group relative overflow-hidden bg-ink-900 ${i === 0 && portfolio.length > 2 ? 'md:row-span-2' : ''}`}
                                >
                                    <img src={item.image} alt={item.alt} loading="lazy" className="h-full max-h-[640px] w-full object-cover transition duration-700 group-hover:scale-[1.08]" />
                                    <figcaption className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-ink-950/90 to-transparent p-4 pt-16">
                                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-300">{item.alt}</span>
                                        <button type="button" data-track="solution_projeto_whatsapp" onClick={() => falar(`Olá! Vi o projeto "${item.alt}" no site da T3 Solution e quero um projeto como este.`)} className="inline-flex items-center gap-2 bg-brand-neon px-4 py-2.5 text-sm font-semibold text-ink-950 transition-colors hover:bg-brand-neonHover">
                                            <WhatsAppIcon className="h-4 w-4" /> Quero um projeto como este
                                        </button>
                                    </figcaption>
                                </motion.figure>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ============================ DÚVIDAS ============================ */}
            <section id="duvidas" className="scroll-mt-20 border-t border-white/[0.08] bg-ink-950">
                <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-14 px-4 py-20 md:px-8 md:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                    <div>
                        <p className={`mb-4 ${eyebrow}`}>Dúvidas frequentes</p>
                        <h2 className="text-4xl font-light uppercase leading-[0.95] tracking-tight text-ink-100 md:text-6xl">Perguntas<br />e respostas</h2>
                        <p className="mt-6 max-w-[42ch] leading-relaxed text-ink-400">Não achou a sua? Um atendente responde pelo WhatsApp.</p>
                        <button type="button" data-track="solution_faq_whatsapp" onClick={() => falar()} className={`mt-8 ${btnPrimary}`}>
                            <WhatsAppIcon className="h-4 w-4" /> Falar com um atendente
                        </button>
                    </div>
                    <div className="border-t border-white/[0.08]">
                        {FAQ.map((item, i) => {
                            const isOpen = open === i;
                            return (
                                <div key={item.q} className="border-b border-white/[0.08]">
                                    <h3>
                                        <button type="button" aria-expanded={isOpen} aria-controls={`faq-${i}`} onClick={() => setOpen(isOpen ? null : i)} className="flex w-full items-center justify-between gap-6 py-6 text-left text-lg text-ink-100 transition-colors hover:text-brand-neon">
                                            {item.q}
                                            {isOpen ? <Minus className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />}
                                        </button>
                                    </h3>
                                    <div id={`faq-${i}`} hidden={!isOpen} className="max-w-[62ch] pb-6 leading-relaxed text-ink-400">{item.a}</div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ============================ CHAMADA FINAL ============================ */}
            <CtaBand title={<>Quer um<br />painel de LED?</>} scenes={CTA_SCENES}>
                <button type="button" data-track="solution_cta_whatsapp" onClick={() => falar()} className={btnDark}>
                    <WhatsAppIcon className="h-4 w-4" /> Falar com um atendente
                </button>
                <a href="#solucao-completa" className={btnOnOrange}>Ver a solução completa</a>
            </CtaBand>
        </>
    );
}
