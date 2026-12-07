---
name: graphql-yoga
description: >-
  Guides GraphQL API development using schema-first SDL modules, GraphQL Yoga on
  Express, Envelop security plugins, per-request DataLoaders, SSE subscriptions
  backed by Redis Pub/Sub, and GraphQL Code Generator (@eventos/graphql). Use
  this skill when defining or editing .graphql schemas, resolvers, dataloaders,
  subscriptions, error formatting, or running codegen.
---

# GraphQL Yoga & Codegen (`apps/api` + `@eventos/graphql`)

## Princípios
- **Schema-first por módulo:** cada Bounded Context define seu contrato em `apps/api/src/modules/<modulo>/presentation/graphql/schema.graphql` usando `extend type Query`, `extend type Mutation` e `extend type Subscription`.
- Tipos base (`scalar DateTime`, `scalar UUID`, `type Query`, `type Mutation`, `type Subscription`, paginação) ficam em `apps/api/src/shared/presentation/graphql/base.graphql`.
- **Nunca** espelhar entidades de domínio ou tabelas Drizzle 1:1 no schema; exponha apenas o contrato de apresentação.
- O servidor monta no Express via middleware (`app.use('/graphql', yoga)`).

## Resolvers finos
Um resolver só faz 5 coisas:
1. Checa autenticação / `role` (`requireAuth`, `requireRole`).
2. Valida `args` com **Zod** (`presentation/validators`).
3. Monta o *Input DTO* (incluindo headers do contexto quando aplicável: `idempotencyKey`, `queuePass`, `requestId`).
4. Chama o `UseCase.execute(dto)` (ou `context.loaders.*` em field resolvers).
5. Mapeia o *Output DTO* para o tipo GraphQL.

## Mapeamento de erros
- Erros `DomainError` são convertidos em `GraphQLError` com `extensions.code` (ex.: `SEAT_UNAVAILABLE`, `HALF_PRICE_QUOTA_EXCEEDED`, `CPF_LIMIT_EXCEEDED`, `QUEUE_PASS_INVALID`, `TRANSFER_CUTOFF_REACHED`, `UNAUTHENTICATED`, `FORBIDDEN`).
- Erros de validação **Zod** retornam `BAD_USER_INPUT` com lista de campos inválidos (`extensions.fields`).
- Erros inesperados (infra/bugs) são **mascarados** pelo GraphQL Yoga (`maskedErrors: true`) e logados via Pino com `traceId` e `requestId` — nunca vazar stack trace ou SQL ao cliente.

## DataLoader (Anti N+1)
- **Sempre** instanciar `DataLoader` dentro da `contextFactory` (**por requisição**). Nunca criar instância global/singleton (evita vazar dados entre usuários e cache obsoleto).
- Retornar resultados **na mesma ordem** das `keys` recebidas (e `null` ou `Error` quando não encontrado).

```ts
import DataLoader from 'dataloader';
import type { ISectorOutput } from '@/modules/catalog/application/dtos/types';
import type { ICatalogFacade } from '@/modules/catalog';

export const createSectorLoader = (
  catalogFacade: ICatalogFacade,
): DataLoader<string, ISectorOutput | null> =>
  new DataLoader<string, ISectorOutput | null>(async (sectorIds: readonly string[]) => {
    const sectors = await catalogFacade.findSectorsByIds([...sectorIds]);
    const byId = new Map<string, ISectorOutput>(sectors.map((s) => [s.id, s]));
    return sectorIds.map((id) => byId.get(id) ?? null);
  });
```

## Segurança & Performance (Envelop Plugins)
Configurar no `createYoga({ plugins: [...] })`:
- **Limite de profundidade** (ex.: `maxDepth: 7`).
- **Limite de complexidade/custo** de query (ex.: bloqueando listas aninhadas abusivas) e limite de aliases (`maxAliases`).
- **Desabilitar introspection** quando `NODE_ENV === 'production'`.
- **Instrumentação OpenTelemetry** nos resolvers para expor spans e `graphql_resolver_duration_seconds`.
- **Paginação obrigatória** em listagens públicas (com teto `maxLimit`, ex.: `50`).

## Tempo real: SSE Subscriptions + Redis Pub/Sub
- Usar **SSE nativo do GraphQL Yoga** (sem servidor WebSocket separado).
- Como existem múltiplas réplicas da API atrás do Nginx, toda publicação/assinatura passa pelo **Redis Pub/Sub** (conexão dedicada para `subscriber`, separada do client Redis de comandos!).
- Canais padronizados:
  - `pubsub:queue:{eventId}` — posição, ETA, admissão (`queuePass`) e avisos do organizador.
  - `pubsub:seats:{eventId}:{sectorId}` — mudanças de status de assentos **agrupadas em batch (~1s)** para não saturar clientes em pico de abertura.
  - `pubsub:organizer:{eventId}` — métricas ao vivo (vendas/min, fila, carrinhos ativos, abandono) e alertas `CONFLICT_OFFLINE`.
- Sempre limpar a assinatura (`unsubscribe`) no `finally` do `AsyncGenerator` quando o cliente desconectar (evitar memory leak).
- **Web:** `graphql-sse` ou `EventSource`/`fetch` streaming. **Mobile (Expo):** streaming via `expo/fetch` (ou `react-native-sse`) com reconexão exponencial.

## GraphQL Code Generator (`packages/graphql`)
1. Sempre que alterar qualquer `.graphql` em `apps/api` ou operação (`queries/*.graphql`, `mutations/*.graphql`, `subscriptions/*.graphql`) em `packages/graphql`, execute:
   ```powershell
   pnpm --filter @eventos/graphql codegen
   ```
2. Saídas esperadas:
   - Tipos de resolvers estritos para `apps/api`.
   - Documentos tipados + tipos de resposta/variáveis exportados por `@eventos/graphql` para `apps/web` e `apps/mobile`.
3. Nunca editar manualmente arquivos gerados (`*.generated.ts`); sempre ajustar o `.graphql` e rodar `codegen`.

## Verificação
1. Rodar `pnpm --filter @eventos/graphql codegen` e confirmar zero erros de schema.
2. Validar que todo field resolver de relacionamento usa `DataLoader`.
3. Rodar `pnpm --filter @eventos/api typecheck` e testes de integração GraphQL (incluindo teste de profundidade máxima e mapeamento de `DomainError`).
