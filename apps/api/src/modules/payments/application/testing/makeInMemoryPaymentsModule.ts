import type { IPaymentsTicketingPort } from '@/modules/payments/application/ports/IPaymentsTicketingPort.js';
import { FakePaymentGateway } from '@/modules/payments/application/testing/FakePaymentGateway.js';
import { InMemoryPaymentRepository } from '@/modules/payments/application/testing/InMemoryPaymentRepository.js';
import { createPaymentsModuleWithDeps, type IPaymentsModule } from '@/modules/payments/index.js';
import type { ITransactionContext, IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { InMemoryIdempotencyStore } from '@/shared/application/testing/InMemoryIdempotencyStore.js';
import { InMemoryOutboxRepository } from '@/shared/application/testing/InMemoryOutboxRepository.js';
import { InMemoryRateLimiter } from '@/shared/application/testing/InMemoryRateLimiter.js';

const NOOP_UOW: IUnitOfWork = {
  run: async <TResult>(work: (tx: ITransactionContext) => Promise<TResult>): Promise<TResult> =>
    work({ client: {} }),
};

export function makeInMemoryPaymentsModule(
  ticketingPort: IPaymentsTicketingPort,
  webhookSecret = 'test-webhook-secret-123456',
): IPaymentsModule {
  return createPaymentsModuleWithDeps({
    paymentRepository: new InMemoryPaymentRepository(),
    paymentGateway: new FakePaymentGateway(),
    ticketingPort,
    outboxRepository: new InMemoryOutboxRepository(),
    idempotencyStore: new InMemoryIdempotencyStore(),
    rateLimiter: new InMemoryRateLimiter(),
    unitOfWork: NOOP_UOW,
    webhookSecret,
  });
}
