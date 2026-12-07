# `@eventos/graphql`

Pacote responsável pelos **documentos GraphQL e tipos TypeScript gerados** via **GraphQL Code Generator** a partir dos schemas `.graphql` de `apps/api`.

## Como funciona

- Schema de entrada: `../../apps/api/src/**/presentation/graphql/*.graphql`
- Operações: `src/operations/**/*.graphql` (ex.: `queries/health.graphql`)
- Saídas geradas: `src/generated/graphql.generated.ts` e `src/generated/resolvers.generated.ts`

> **Regra:** nunca edite manualmente arquivos `*.generated.ts`. Ajuste o `.graphql` e execute `codegen`.

## Scripts

```powershell
pnpm --filter @eventos/graphql codegen
pnpm --filter @eventos/graphql build
pnpm --filter @eventos/graphql typecheck
pnpm --filter @eventos/graphql lint
```
