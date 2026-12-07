# `@eventos/design-tokens`

Fonte única de verdade para **cores, espaçamentos, raios e tipografia** compartilhados entre Web (`apps/web`) e Mobile (`apps/mobile`).

## Saídas Geradas (`dist/`)

- `dist/index.js` + `dist/index.d.ts` — objeto `tokens` tipado em TypeScript (consumido pelo Mobile).
- `dist/tokens.css` — variáveis CSS (`:root { --color-brand-primary: ...; }`, consumido pelo Web/Storybook).
- `dist/tokens.scss` — variáveis SCSS referenciando as CSS custom properties.

## Scripts

```powershell
pnpm --filter @eventos/design-tokens build
pnpm --filter @eventos/design-tokens typecheck
pnpm --filter @eventos/design-tokens lint
pnpm --filter @eventos/design-tokens test
```
