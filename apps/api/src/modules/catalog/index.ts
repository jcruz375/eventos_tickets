import type { IResolvers } from '@graphql-tools/utils';
import type { Router } from 'express';
import {
  toSeatOutput,
  toSectorOutput,
  toTicketBatchOutput,
  type ISeatOutput,
  type ISectorOutput,
  type ITicketBatchOutput,
} from '@/modules/catalog/application/dtos/types.js';
import type { IObjectStorageService } from '@/modules/catalog/application/ports/IObjectStorageService.js';
import { CreateCoverUploadPresignUseCase } from '@/modules/catalog/application/use-cases/CreateCoverUploadPresignUseCase.js';
import { CreateEventUseCase } from '@/modules/catalog/application/use-cases/CreateEventUseCase.js';
import { CreateSectorUseCase } from '@/modules/catalog/application/use-cases/CreateSectorUseCase.js';
import { CreateTicketBatchUseCase } from '@/modules/catalog/application/use-cases/CreateTicketBatchUseCase.js';
import { DeleteSectorUseCase } from '@/modules/catalog/application/use-cases/DeleteSectorUseCase.js';
import { DeleteTicketBatchUseCase } from '@/modules/catalog/application/use-cases/DeleteTicketBatchUseCase.js';
import { GenerateSectorSeatsUseCase } from '@/modules/catalog/application/use-cases/GenerateSectorSeatsUseCase.js';
import { GetEventByIdUseCase } from '@/modules/catalog/application/use-cases/GetEventByIdUseCase.js';
import { GetEventBySlugUseCase } from '@/modules/catalog/application/use-cases/GetEventBySlugUseCase.js';
import { ListOrganizerEventsUseCase } from '@/modules/catalog/application/use-cases/ListOrganizerEventsUseCase.js';
import { ListPublicEventsUseCase } from '@/modules/catalog/application/use-cases/ListPublicEventsUseCase.js';
import { PublishEventUseCase } from '@/modules/catalog/application/use-cases/PublishEventUseCase.js';
import { UpdateEventUseCase } from '@/modules/catalog/application/use-cases/UpdateEventUseCase.js';
import { UpdateSectorUseCase } from '@/modules/catalog/application/use-cases/UpdateSectorUseCase.js';
import { UpdateTicketBatchUseCase } from '@/modules/catalog/application/use-cases/UpdateTicketBatchUseCase.js';
import type { IEventRepository } from '@/modules/catalog/domain/repositories/IEventRepository.js';
import type { ISeatRepository } from '@/modules/catalog/domain/repositories/ISeatRepository.js';
import type { ISectorRepository } from '@/modules/catalog/domain/repositories/ISectorRepository.js';
import type { ITicketBatchRepository } from '@/modules/catalog/domain/repositories/ITicketBatchRepository.js';
import { DrizzleEventRepository } from './infrastructure/persistence/DrizzleEventRepository.js';
import { DrizzleSeatRepository } from './infrastructure/persistence/DrizzleSeatRepository.js';
import { DrizzleSectorRepository } from './infrastructure/persistence/DrizzleSectorRepository.js';
import { DrizzleTicketBatchRepository } from './infrastructure/persistence/DrizzleTicketBatchRepository.js';
import { MinioObjectStorageService } from './infrastructure/storage/MinioObjectStorageService.js';
import type { ICatalogLoaderFacade } from '@/modules/catalog/presentation/graphql/dataloaders.js';
import { createCatalogResolvers } from '@/modules/catalog/presentation/graphql/resolvers.js';
import { createUploadsRouter } from '@/modules/catalog/presentation/rest/uploadsRouter.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { env } from '@/shared/config/env.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';
import { DrizzleUnitOfWork } from '@/shared/infrastructure/database/DrizzleUnitOfWork.js';
import type {
  IAccessTokenVerifier,
  IGraphQLContext,
} from '@/shared/presentation/graphql/context.js';

export interface ICatalogFacade extends ICatalogLoaderFacade {
  getPublicUrl(key: string): string;
}

export interface ICatalogModule {
  facade: ICatalogFacade;
  resolvers: IResolvers<unknown, IGraphQLContext>;
  uploadsRouter: Router;
  dispose(): Promise<void>;
}

export interface ICatalogModuleDeps {
  eventRepository: IEventRepository;
  sectorRepository: ISectorRepository;
  seatRepository: ISeatRepository;
  batchRepository: ITicketBatchRepository;
  objectStorage: IObjectStorageService;
  unitOfWork: IUnitOfWork;
  accessTokenVerifier: IAccessTokenVerifier;
  dispose?: () => Promise<void>;
}

export function createCatalogModuleWithDeps(deps: ICatalogModuleDeps): ICatalogModule {
  const resolvers = createCatalogResolvers({
    listPublicEvents: new ListPublicEventsUseCase(deps.eventRepository, deps.objectStorage),
    listOrganizerEvents: new ListOrganizerEventsUseCase(deps.eventRepository, deps.objectStorage),
    getEventBySlug: new GetEventBySlugUseCase(deps.eventRepository, deps.objectStorage),
    getEventById: new GetEventByIdUseCase(deps.eventRepository, deps.objectStorage),
    createEvent: new CreateEventUseCase(deps.eventRepository, deps.objectStorage),
    updateEvent: new UpdateEventUseCase(deps.eventRepository, deps.objectStorage),
    publishEvent: new PublishEventUseCase(
      deps.eventRepository,
      deps.sectorRepository,
      deps.batchRepository,
      deps.objectStorage,
    ),
    createSector: new CreateSectorUseCase(deps.eventRepository, deps.sectorRepository),
    updateSector: new UpdateSectorUseCase(
      deps.eventRepository,
      deps.sectorRepository,
      deps.batchRepository,
    ),
    deleteSector: new DeleteSectorUseCase(
      deps.eventRepository,
      deps.sectorRepository,
      deps.seatRepository,
    ),
    generateSectorSeats: new GenerateSectorSeatsUseCase(
      deps.eventRepository,
      deps.sectorRepository,
      deps.seatRepository,
      deps.batchRepository,
      deps.unitOfWork,
    ),
    createTicketBatch: new CreateTicketBatchUseCase(
      deps.eventRepository,
      deps.sectorRepository,
      deps.batchRepository,
    ),
    updateTicketBatch: new UpdateTicketBatchUseCase(
      deps.eventRepository,
      deps.sectorRepository,
      deps.batchRepository,
    ),
    deleteTicketBatch: new DeleteTicketBatchUseCase(
      deps.eventRepository,
      deps.sectorRepository,
      deps.batchRepository,
    ),
  });

  const uploadsRouter = createUploadsRouter({
    accessTokenVerifier: deps.accessTokenVerifier,
    createCoverUploadPresign: new CreateCoverUploadPresignUseCase(deps.objectStorage),
  });

  const facade: ICatalogFacade = {
    findSectorsByEventIds: async (eventIds: readonly string[]): Promise<ISectorOutput[]> => {
      const rows = await deps.sectorRepository.findByEventIds(eventIds);
      return rows.map(toSectorOutput);
    },
    findBatchesBySectorIds: async (sectorIds: readonly string[]): Promise<ITicketBatchOutput[]> => {
      const rows = await deps.batchRepository.findBySectorIds(sectorIds);
      return rows.map(toTicketBatchOutput);
    },
    findSeatsBySectorIds: async (sectorIds: readonly string[]): Promise<ISeatOutput[]> => {
      const rows = await deps.seatRepository.findBySectorIds(sectorIds);
      return rows.map(toSeatOutput);
    },
    getPublicUrl: (key: string): string => deps.objectStorage.getPublicUrl(key),
  };

  return {
    facade,
    resolvers,
    uploadsRouter,
    dispose: async (): Promise<void> => {
      await deps.dispose?.();
    },
  };
}

export function createCatalogModule(accessTokenVerifier: IAccessTokenVerifier): ICatalogModule {
  const pool = createDbPool(env.DATABASE_URL);
  const db = createDb(pool);
  const objectStorage = new MinioObjectStorageService({
    endpoint: env.MINIO_ENDPOINT,
    publicUrl: env.MINIO_PUBLIC_URL,
    region: env.MINIO_REGION,
    bucket: env.MINIO_BUCKET,
    accessKeyId: env.MINIO_ROOT_USER,
    secretAccessKey: env.MINIO_ROOT_PASSWORD,
  });

  return createCatalogModuleWithDeps({
    eventRepository: new DrizzleEventRepository(db),
    sectorRepository: new DrizzleSectorRepository(db),
    seatRepository: new DrizzleSeatRepository(db),
    batchRepository: new DrizzleTicketBatchRepository(db),
    objectStorage,
    unitOfWork: new DrizzleUnitOfWork(db),
    accessTokenVerifier,
    dispose: async (): Promise<void> => {
      objectStorage.dispose();
      await pool.end();
    },
  });
}
