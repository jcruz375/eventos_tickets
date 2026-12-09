import { InMemorySeatLockService } from '@/modules/ticketing/application/testing/InMemorySeatLockService.js';
import { InMemoryEventCpfQuotaRepository } from '@/modules/ticketing/application/testing/InMemoryEventCpfQuotaRepository.js';
import { InMemoryOrderRepository } from '@/modules/ticketing/application/testing/InMemoryOrderRepository.js';
import { InMemoryTicketRepository } from '@/modules/ticketing/application/testing/InMemoryTicketRepository.js';
import { FakeTotpSecretProtector } from '@/modules/ticketing/application/testing/FakeTotpSecretProtector.js';
import type { ITicketingCatalogPort } from '@/modules/ticketing/application/ports/ITicketingCatalogPort.js';
import type { ITicketingIdentityPort } from '@/modules/ticketing/application/ports/ITicketingIdentityPort.js';
import { createTicketingModuleWithDeps, type ITicketingModule } from '@/modules/ticketing/index.js';
import type { ITransactionContext, IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { InMemoryIdempotencyStore } from '@/shared/application/testing/InMemoryIdempotencyStore.js';
import { InMemoryOutboxRepository } from '@/shared/application/testing/InMemoryOutboxRepository.js';
import { InMemoryRateLimiter } from '@/shared/application/testing/InMemoryRateLimiter.js';

const NOOP_UOW: IUnitOfWork = {
  run: async <TResult>(work: (tx: ITransactionContext) => Promise<TResult>): Promise<TResult> =>
    work({ client: {} }),
};

export function makeInMemoryTicketingModule(
  catalogPort: ITicketingCatalogPort,
  identityPort: ITicketingIdentityPort,
): ITicketingModule {
  return createTicketingModuleWithDeps({
    orderRepository: new InMemoryOrderRepository(),
    ticketRepository: new InMemoryTicketRepository(),
    cpfQuotaRepository: new InMemoryEventCpfQuotaRepository(),
    catalogPort,
    identityPort,
    seatLockService: new InMemorySeatLockService(),
    totpSecretProtector: new FakeTotpSecretProtector(),
    outboxRepository: new InMemoryOutboxRepository(),
    idempotencyStore: new InMemoryIdempotencyStore(),
    rateLimiter: new InMemoryRateLimiter(),
    unitOfWork: NOOP_UOW,
  });
}
