import { createCatalogModuleWithDeps, type ICatalogModule } from '@/modules/catalog/index.js';
import type { IAccessTokenVerifier } from '@/shared/presentation/graphql/context.js';
import { FakeObjectStorageService } from './FakeObjectStorageService.js';
import { InMemoryEventRepository } from './InMemoryEventRepository.js';
import { InMemorySeatRepository } from './InMemorySeatRepository.js';
import { InMemorySectorRepository } from './InMemorySectorRepository.js';
import { InMemoryTicketBatchRepository } from './InMemoryTicketBatchRepository.js';
import { InMemoryUnitOfWork } from './InMemoryUnitOfWork.js';

const NOOP_VERIFIER: IAccessTokenVerifier = {
  verifyAccessToken: () => null,
};

export function makeInMemoryCatalogModule(
  accessTokenVerifier: IAccessTokenVerifier = NOOP_VERIFIER,
): ICatalogModule {
  return createCatalogModuleWithDeps({
    eventRepository: new InMemoryEventRepository(),
    sectorRepository: new InMemorySectorRepository(),
    seatRepository: new InMemorySeatRepository(),
    batchRepository: new InMemoryTicketBatchRepository(),
    objectStorage: new FakeObjectStorageService(),
    unitOfWork: new InMemoryUnitOfWork(),
    accessTokenVerifier,
  });
}
