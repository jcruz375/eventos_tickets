---
name: backend-ddd
description: >-
  Guides backend development in apps/api using classic 4-layer DDD, Node.js,
  Express, TypeScript strict, Drizzle ORM, Zod validation, manual DI
  (Composition Root), typed domain errors, and JWT auth. Use this skill when
  creating or modifying Bounded Contexts, entities, value objects, use cases,
  repositories, mappers, domain events, auth flows, or REST routes in apps/api.
---

# Backend DDD (`apps/api`)

## Bounded Contexts

Todos os módulos vivem em `apps/api/src/modules/`:
`identity` · `catalog` · `waiting-room` · `ticketing` · `payments` · `checkin` · `antifraud`

Código transversal (classes base, Drizzle client, Redis, RabbitMQ, Outbox, logger Pino, OTel) vive em `apps/api/src/shared/`. Projeções de monitoramento ao vivo do organizador vivem em `apps/api/src/modules/monitoring/`.

### Regra de fronteiras
- **Proibido** importar `infrastructure/` ou `schema.ts` (Drizzle) de outro módulo.
- Comunicação síncrona: somente via *Facade* / *Port* exportada no `index.ts` do módulo dono do dado.
- Comunicação assíncrona (preferida): gravar `IDomainEvent` em `outbox_events` na **mesma transação SQL** do estado alterado.

## Anatomia das 4 camadas (sem CQRS)

```text
apps/api/src/modules/<modulo>/
├── domain/
│   ├── entities/           # Regras e invariantes (TS 100% puro)
│   ├── value-objects/      # Imutáveis: Cpf, Money, Email, TotpSecret
│   ├── events/             # IDomainEvent payloads
│   ├── errors/             # Subclasses de DomainError
│   ├── repositories/       # Interfaces (IOrderRepository)
│   └── constants.ts        # Enums e constantes de domínio
├── application/
│   ├── dtos/               # Interfaces de entrada/saída (prefixo I)
│   ├── ports/              # Interfaces de infra (ISeatLockService, IPaymentGateway)
│   └── use-cases/          # 1 classe/função por ação + *.spec.ts colocated
├── infrastructure/
│   ├── persistence/        # schema.ts (Drizzle), *Mapper.ts, Drizzle*Repository.ts
│   ├── cache/              # Implementações Redis
│   └── messaging/          # Consumers RabbitMQ
├── presentation/
│   ├── graphql/            # schema.graphql, resolvers.ts, dataloaders.ts
│   ├── rest/               # Apenas rotas pontuais (/health, /metrics, /webhooks/*, /uploads/*)
│   └── validators/         # Schemas Zod (validação de formato de entrada)
└── index.ts                # Composition Root (DI manual via factories)
```

> Equivalência mental (Laravel → DDD): `FormRequest` → Zod (`presentation/validators`) · `Controller` → Resolver/Controller fino · `Action` → `UseCase` (`application/use-cases`) · `Model` → `Entity` (`domain`) + `Mapper` + `DrizzleRepository` (`infrastructure`).

## Regras por camada

### 1. `domain/` (100% puro)
- Zero imports de `express`, `graphql-yoga`, `drizzle-orm`, `ioredis`, `amqplib`, `zod` ou `pino`.
- Construtor privado + factories `Entity.create(props)` (nova instância, valida invariantes, registra *Domain Event*) e `Entity.reconstitute(props, id)` (hidratação do banco sem disparar eventos).
- Erros de negócio herdam de `DomainError` (`code: string`, `httpStatus: number`, `details?: Record<string, unknown>`). Nunca usar `throw new Error('...')` genérico para regra de negócio.
- Dinheiro sempre em **centavos inteiros** (`priceCents: number` / `Money` VO); nunca `float`.

### 2. `application/`
- Cada `UseCase` possui um único método `execute(input: I...Input): Promise<I...Output>`.
- Recebe todas as dependências via construtor (interfaces `I*Repository`, `I*Port`, `IUnitOfWork`).
- Orquestra transações, locks, chamadas de domínio e gravação de eventos no Outbox. Não conhece HTTP/GraphQL nem SQL.

### 3. `infrastructure/`
- **Nunca** retornar linhas do Drizzle para fora do repositório — converter sempre via `Mapper.toDomain(row)` e `Mapper.toPersistence(entity)`.
- **Ordem determinística de locks (`SELECT ... FOR UPDATE`):**
  1. `ticket_batches` (`ORDER BY id ASC`)
  2. `sectors` (`ORDER BY id ASC`)
  3. `event_cpf_quotas` (`INSERT ... ON CONFLICT DO NOTHING` antes do lock)
  4. `seats` (`ORDER BY id ASC`)
- **Outbox transacional:** passar `tx` do Drizzle tanto para o repositório quanto para `outboxRepository.save(events, tx)` (incluindo `trace_context_json` W3C).

### 4. `presentation/` & `index.ts` (DI manual)
- Sem decorators (`reflect-metadata`, `tsyringe`). Instanciar dependências explicitamente em `create<Modulo>Module(deps)` no `index.ts`.
- Rotas REST ficam restritas a:
  - `GET /health` e `GET /ready`
  - `GET /metrics` (Prometheus)
  - `POST /webhooks/payments` (validar assinatura HMAC com `crypto.timingSafeEqual` e raw body)
  - `POST /uploads/presign` (MinIO URL pré-assinada autenticada)

## Padrão mínimo de referência

```ts
// domain/errors/SeatUnavailableError.ts
import { DomainError } from '@/shared/domain/DomainError';

export class SeatUnavailableError extends DomainError {
  public constructor(seatId: string) {
    super('Assento indisponível para reserva.', 'SEAT_UNAVAILABLE', 409, { seatId });
  }
}
```

```ts
// application/use-cases/ReserveSeatsUseCase.ts
import type { IReserveSeatsInput, IReserveSeatsOutput } from '@/modules/ticketing/application/dtos/types';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository';
import type { ISeatLockService } from '@/modules/ticketing/application/ports/ISeatLockService';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork';

export class ReserveSeatsUseCase {
  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly seatLockService: ISeatLockService,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  public async execute(input: IReserveSeatsInput): Promise<IReserveSeatsOutput> {
    // 1. Escudo Redis (SET NX EX) -> libera locks parciais se falhar
    // 2. unitOfWork.run(async (tx) => { locks determinísticos + domínio + persistência + outbox })
    // 3. Retorna Output DTO (nunca a Entity)
    throw new Error(`Not implemented for ${input.eventId}`);
  }
}
```

## Autenticação JWT (`identity`)
- Senhas com `argon2` (`argon2id`).
- **Access token** curto (ex.: `15m`, stateless JWT com `sub`, `role`, `jti`).
- **Refresh token** longo (ex.: `7d`), armazenado com **hash** no Redis (`auth:rt:{familyId}`) com **rotação a cada uso**. Se um refresh token já usado for reenviado, revogar **toda a família** e registrar log de segurança.
- Transporte aceito no middleware de contexto:
  - Web: cookies `HttpOnly`, `SameSite=Lax`, `Secure` (em prod).
  - Mobile: header `Authorization: Bearer <token>`.
- CPF armazenado em 3 colunas: `cpf_encrypted` (AES-256-GCM), `cpf_hash` (HMAC-SHA256 com *pepper*) e `cpf_masked` (`***.456.789-**`).

## Verificação
1. Confirmar que nenhum arquivo em `domain/` importa libs externas de infra.
2. Confirmar que não há imports cruzando `infrastructure/` entre módulos.
3. Rodar:
   - `pnpm --filter @eventos/api typecheck`
   - `pnpm --filter @eventos/api lint`
   - `pnpm --filter @eventos/api test`
