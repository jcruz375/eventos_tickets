# `@eventos/mobile` — App Comprador & Portaria (Staff)

Aplicação **React Native + Expo (SDK 53) + Expo Router** com `StyleSheet.create` consumindo `@eventos/design-tokens` e testes com **jest-expo**.

## Route Groups

- `app/index.tsx` — Hub inicial com navegação para os fluxos.
- `app/(auth)/` — Autenticação (placeholder Sprint 0).
- `app/(buyer)/` — Experiência do Comprador (placeholder Sprint 0).
- `app/(staff)/` — Portaria / Staff (placeholder Sprint 0).

## Monorepo pnpm

O `metro.config.mjs` está configurado com `watchFolders` apontando para a raiz do monorepo e `nodeModulesPaths` resolvendo `@eventos/design-tokens` e `@eventos/graphql`.

## Scripts

```powershell
pnpm --filter @eventos/mobile start
pnpm --filter @eventos/mobile typecheck
pnpm --filter @eventos/mobile lint
pnpm --filter @eventos/mobile test
```
