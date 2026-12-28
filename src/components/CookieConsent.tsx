import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { consentGranted, trackingAllowed } from '@/lib/analytics';
import { Consent, readConsent, saveConsent } from '@/lib/tags';

export const ABRIR_PREFERENCIAS = 't3:preferencias-cookies';

/**
 * Aviso de privacidade: faixa compacta no rodapé da tela.
 * Três níveis (LGPD, consentimento por finalidade):
 *  - "Só o essencial": login, orçamento e reCAPTCHA;
 *  - estatísticas próprias e anônimas (antigo "Entendi");
 *  - "Aceitar todos": também as ferramentas de anúncio da agência (Google, Meta) pelo Google Tag Manager.
 * Até a escolha, só a tag do Google Ads roda, sem cookies (ver lib/tags.ts); recusar tira a tag da página.
 * Quem tinha aceitado só as estatísticas vê o aviso de novo uma vez, porque a finalidade de anúncios é nova.
 */
export function CookieConsent() {
    const [visible, setVisible] = useState(false);
    const [custom, setCustom] = useState(false);
    const [stats, setStats] = useState(true);
    const [ads, setAds] = useState(false);

    useEffect(() => {
        // Espera a página aparecer antes de mostrar o aviso
        const atual = readConsent();
        const t = setTimeout(() => { if (!atual || atual === 'acknowledged') setVisible(true); }, 1200);
        // "Preferências de cookies" no rodapé reabre o aviso para mudar a escolha
        const reabrir = () => {
            const c = readConsent();
            setStats(c !== 'essential');
            setAds(c === 'all');
            setCustom(true);
            setVisible(true);
        };
        window.addEventListener(ABRIR_PREFERENCIAS, reabrir);
        return () => { clearTimeout(t); window.removeEventListener(ABRIR_PREFERENCIAS, reabrir); };
    }, []);

    const choose = (value: Consent) => {
        const statsBefore = trackingAllowed();
        const reloading = saveConsent(value);
        if (value === 'essential') {
            try { localStorage.removeItem('@t3:first-touch'); } catch { /* storage indisponível */ }
        } else if (!statsBefore && !reloading) {
            // Se a página vai recarregar, a visita é contada na volta
            consentGranted();
        }
        setVisible(false);
        setCustom(false);
    };
    const saveCustom = () => choose(ads ? 'all' : stats ? 'stats' : 'essential');

    const check = 'mt-0.5 h-4 w-4 shrink-0 accent-brand-neon';

    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 40, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                    role="region"
                    aria-label="Aviso de privacidade"
                    className="fixed inset-x-0 bottom-0 z-[9999] border-t border-white/10 bg-ink-950/95 backdrop-blur md:inset-x-auto md:bottom-6 md:right-6 md:max-w-md md:border"
                >
                    <div className="flex flex-col gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:p-4">
                        <p className="text-xs leading-relaxed text-ink-300 md:text-sm">
                            Usamos o essencial (login, orçamento e reCAPTCHA), estatísticas de visita próprias e, se você aceitar,
                            ferramentas de anúncio (Google e Meta) para medir nossas campanhas. Até você escolher, o Google Ads
                            recebe só o aviso da visita, sem cookies.{' '}
                            <Link to="/privacidade" className="text-ink-100 underline underline-offset-2 hover:text-brand-neon">Privacidade</Link>
                        </p>
                        {custom && (
                            <fieldset className="flex flex-col gap-2 text-xs text-ink-300 md:text-sm">
                                <legend className="sr-only">Escolha os cookies</legend>
                                <label className="flex items-start gap-2 opacity-70">
                                    <input type="checkbox" checked disabled className={check} /> Essenciais (sempre ativos)
                                </label>
                                <label className="flex items-start gap-2">
                                    <input type="checkbox" checked={stats} onChange={(e) => { setStats(e.target.checked); if (!e.target.checked) setAds(false); }} className={check} />
                                    Estatísticas de visita próprias e anônimas
                                </label>
                                <label className="flex items-start gap-2">
                                    <input type="checkbox" checked={ads} onChange={(e) => { setAds(e.target.checked); if (e.target.checked) setStats(true); }} className={check} />
                                    Anúncios e campanhas (Google, Meta)
                                </label>
                            </fieldset>
                        )}
                        <div className="flex flex-wrap items-center justify-end gap-2">
                            {custom ? (
                                <button type="button" onClick={saveCustom} className="min-h-[44px] border border-white/15 px-4 text-sm text-ink-100 hover:border-white/40">
                                    Salvar escolha
                                </button>
                            ) : (
                                <button type="button" onClick={() => setCustom(true)} className="min-h-[44px] px-2 text-sm text-ink-300 underline underline-offset-2 hover:text-ink-100">
                                    Personalizar
                                </button>
                            )}
                            <button type="button" onClick={() => choose('essential')} className="min-h-[44px] border border-white/15 px-4 text-sm text-ink-300 hover:text-ink-100">
                                Só o essencial
                            </button>
                            <button type="button" onClick={() => choose('all')} className="min-h-[44px] bg-brand-neon px-5 text-sm font-semibold text-ink-950 hover:bg-brand-neonHover">
                                Aceitar todos
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
