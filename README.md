# T3 OOH — Frontend

Site da **T3 LED** em **https://t3led.com.br**: entrada T3 OOH × T3 Solution, mapa interativo de painéis com
carrinho de orçamento, área do cliente, **Gestão** (painel administrativo), **CRM** comercial, reuniões da
equipe e o balão de dúvidas (IA T3). Fala com a API de produção em `https://api.t3led.com.br`
([Backend](https://github.com/T3OOH/Backend)); rotas documentadas em https://docs.t3led.com.br.

## Stack

- **React 19** + **Vite** + **TypeScript**, **React Router 7** (rotas com lazy loading)
- **Tailwind CSS 3** · **Framer Motion** · **GSAP** · **lucide-react**
- **React Hook Form** + **Zod** (formulários)
- **Leaflet / React-Leaflet** (mapa)
- **Axios** (API) · **Socket.IO Client** (chat do CRM e reuniões com WebRTC)
- **jsPDF / @react-pdf/renderer** (propostas e contratos em PDF)
- **TensorFlow.js + COCO-SSD** (foco automático das fotos dos painéis, só na Gestão, por import dinâmico)
- **react-easy-crop** (enquadrar a capa) · **react-helmet-async** (SEO) · **react-google-recaptcha**

## Rodando localmente

O jeito mais simples é o [Ambiente](https://github.com/T3OOH/Ambiente) (Docker com API, banco e dados de exemplo).
Para rodar só este repositório, com Node 22 (`.nvmrc`) e uma API local em `http://localhost:3333`:

```bash
npm ci
cp .env.example .env
npm run dev            # http://localhost:3000
```

### Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `VITE_API_URL` | URL base da API (ex.: `http://localhost:3333`; em produção `https://api.t3led.com.br`) |
| `VITE_RECAPTCHA_SITE_KEY` | Site key pública do Google reCAPTCHA v2 |
| `VITE_GOOGLE_CLIENT_ID` | Login com Google (sem ele, o botão não aparece) |
| `VITE_COMPANY_CNPJ` | CNPJ no rodapé dos contratos em PDF |
| `VITE_MAP_TILES_DARK` / `_LIGHT` / `_ATTRIBUTION` | Mapa base opcional (sem elas, OpenStreetMap com filtro escuro) |

> Variáveis `VITE_*` ficam visíveis no navegador. Nunca coloque segredos aqui.

## Scripts

| Script | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (porta 3000) |
| `npm run build` | Tipos + build de produção em `dist/` + pré-renderização das páginas públicas |
| `npm run typecheck` | Checagem de tipos |
| `npm run lint` | Lint com Oxlint |
| `npm run preview` | Serve a build localmente |

## Rotas

| Área | Rotas |
| --- | --- |
| Público | `/` · `/servicos` · `/mapa` · `/solution` · `/sobre` · `/contato` · `/privacidade` · `/termos` · `/assinatura` |
| Conta | `/login` · `/cadastro` · `/recuperar-senha` · `/atualizar-senha` · `/seguranca/nao-fui-eu` · `/perfil` |
| Gestão | `/dashboard` · `/dashboard/paineis` (novo/editar) · `/dashboard/mapa` · `/dashboard/usuarios` · `/dashboard/pedidos` · `/dashboard/relatorios` · `/dashboard/indicadores` · `/dashboard/trafego` · `/dashboard/registros` · `/dashboard/solution` · `/dashboard/aplicativo` · `/dashboard/info` |
| CRM | `/crm` · `/crm/pipeline` · `/crm/clientes` · `/crm/propostas` · `/crm/proposta/:id` · `/crm/agenda` · `/crm/cupons` · `/crm/aplicativo` |
| Equipe | `/reuniao/:id` |

**Rota nova precisa entrar no `public/.htaccess`**, senão vira 404 em produção (o servidor só entrega a SPA nas
rotas conhecidas e devolve 404 de verdade no resto).

## Estrutura

```
src/
├── App.tsx / main.tsx     # Providers e bootstrap
├── routes/                # Rotas e proteção por perfil
├── layouts/               # MainLayout (site), DashboardLayout (Gestão), CrmLayout, AppShell
├── pages/                 # Páginas públicas, dashboard/, crm/, profile/, legal/, app/
├── components/            # UI compartilhada (Header, Footer, Gateway, balão IA T3, cookies…)
├── features/map/          # Mapa interativo (Leaflet)
├── features/reuniao/      # Reuniões da equipe (WebRTC)
├── contexts/              # Auth, Cart, Theme, Toast
├── services/              # Chamadas à API por recurso
├── schemas/               # Schemas Zod dos formulários
└── lib/                   # axios, socket, imagens (miniaturas), foco das fotos, WebMCP, analytics…
scripts/prerender.mjs      # Um HTML por página pública (título, JSON-LD e conteúdo para buscadores e IAs)
public/                    # .htaccess, robots.txt, sitemap.xml, llms.txt, .well-known (MCP), imagens e vídeos
```

## Desempenho e SEO

- A home tira **100 no Lighthouse de celular**: a entrada (`Gateway`) é estática, as páginas são pré-renderizadas
  e as bibliotecas pesadas (TensorFlow, PDF, mapa) só carregam nas telas que usam. Não puxe nada pesado para a home.
- Fotos dos painéis vêm do Storage em `api.t3led.com.br/storage/v1`; `src/lib/imagens.ts` pede miniaturas
  (`/render/image`, `resize=contain`).
- Para IAs: `llms.txt`, páginas pré-renderizadas, servidor MCP da API (`/mcp`) e WebMCP no navegador.

## Publicação

1. PR com o CI verde (lint, typecheck e build) e *squash merge* na `main`.
2. **O merge publica em produção.** O workflow **Espelho GitLab** envia a `main` para o GitLab
   (`fbr-dev-group/T3Led`), de onde a Hostinger compila e publica `t3led.com.br` (a conexão GitHub da conta
   Hostinger é uma só e atende outra organização).
3. O workflow **Produção** espera o deploy e confere o site no ar.

O `.htaccess` (Hostinger/LiteSpeed) cuida das rotas, do 404 real, do cache e dos cabeçalhos de segurança.
O `vercel.json` é legado do domínio antigo `t3ooh.com` na Vercel.
