# `@eventos/web` — Loja (Comprador) & Painel (Organizador)

Aplicação **Next.js 15 (App Router)** com **SCSS Modules (BEM)**, **Stylelint**, **Storybook** e **Vitest + React Testing Library**.

## Route Groups

- `src/app/(buyer)/page.tsx` (`/`) — Experiência do Comprador (verifica `GET /health` da API).
- `src/app/(organizer)/organizer/page.tsx` (`/organizer`) — Painel do Organizador.

## Convenções

- **Atomic Design** em `src/components/` (`atoms/BaseButton` como exemplo inicial).
- Helper `createBem` (`src/utils/bem.ts`) para classes BEM limpas sem lógica inline no JSX.
- Tokens de `@eventos/design-tokens/css` carregados no `RootLayout` e no Storybook.
- Proibido mega-barrel por camada (`src/components/atoms/index.ts`); importe sempre do componente.

## Scripts

```powershell
pnpm --filter @eventos/web dev
pnpm --filter @eventos/web storybook
pnpm --filter @eventos/web build-storybook
pnpm --filter @eventos/web lint
pnpm --filter @eventos/web lint:styles
pnpm --filter @eventos/web typecheck
pnpm --filter @eventos/web test
pnpm --filter @eventos/web build
```
