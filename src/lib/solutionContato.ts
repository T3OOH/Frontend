import { nextSellerPhone } from '@/lib/contacts';

/**
 * Contato da T3 Solution (venda de painéis de LED). Pedido da T3 em 2026-12-10: enquanto a IA não
 * atende a venda de painéis, o balão e os botões da Solution abrem direto o WhatsApp do comercial.
 */
export function solutionWhatsApp(texto = 'Olá! Vim pela página da T3 Solution e quero falar sobre um painel de LED.') {
    return `https://wa.me/${nextSellerPhone()}?text=${encodeURIComponent(texto)}`;
}

/** Evento que reabre a tela de escolha (T3 OOH x T3 Solution); ouvido no MainLayout. */
export const ABRIR_ESCOLHA = 't3:abrir-escolha';
export const abrirEscolha = () => window.dispatchEvent(new Event(ABRIR_ESCOLHA));
