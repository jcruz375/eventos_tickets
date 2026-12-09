import type { IResolvers } from '@graphql-tools/utils';
import type { Router } from 'express';
import {
  toEventOutput,
  toSeatOutput,
  toSectorOutput,
  toTicketBatchOutput,
  type IEventOutput,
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
import type {
  TEventStatus,
  TSeatStatus,
  TSectorKind,
  TTicketBatchStatus,
} from '@/modules/catalog/domain/constants.js';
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
import type { ITransactionContext, IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { env } from '@/shared/config/env.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';
import { DrizzleUnitOfWork } from '@/shared/infrastructure/database/DrizzleUnitOfWork.js';
import type {
  IAccessTokenVerifier,
  IGraphQLContext,
} from '@/shared/presentation/graphql/context.js';

export interface IEventReservationPolicy {
  id: string;
  organizerId: string;
  title: string;
  venueName: string;
  status: TEventStatus;
  salesOpenAt: Date;
  startsAt: Date;
  transferCutoffHours: number;
  maxTicketsPerCpf: number;
  reservationTtlSeconds: number;
}

export interface ILockedBatchState {
  id: string;
  sectorId: string;
  name: string;
  sortOrder: number;
  priceCents: number;
  capacity: number;
  reservedCount: number;
  soldCount: number;
  status: TTicketBatchStatus;
  startsAt: Date | null;
  endsAt: Date | null;
}

export interface ILockedSectorState {
  id: string;
  eventId: string;
  name: string;
  kind: TSectorKind;
  capacity: number;
  halfPriceQuota: number;
  halfPriceReservedCount: number;
  halfPriceSoldCount: number;
}

export interface ILockedSeatState {
  id: string;
  sectorId: string;
  code: string;
  status: TSeatStatus;
  isBlocked: boolean;
}

export interface IBatchInventoryUpdate {
  id: string;
  reservedCount: number;
  soldCount: number;
  status: TTicketBatchStatus;
}

export interface ISectorInventoryUpdate {
  id: string;
  halfPriceReservedCount: number;
  halfPriceSoldCount: number;
}

export interface ISeatStatusInventoryUpdate {
  seatIds: readonly string[];
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
}

export interface IApplyInventoryUpdatesInput {
  batches: readonly IBatchInventoryUpdate[];
  sectors: readonly ISectorInventoryUpdate[];
  seatStatusUpdates: readonly ISeatStatusInventoryUpdate[];
}

export interface ICatalogFacade extends ICatalogLoaderFacade {
  getPublicUrl(key: string): string;
  findEventsByIds(eventIds: readonly string[]): Promise<IEventOutput[]>;
  findSectorsByIds(sectorIds: readonly string[]): Promise<ISectorOutput[]>;
  findSeatsByIds(seatIds: readonly string[]): Promise<ISeatOutput[]>;
  findEventReservationPolicy(
    eventId: string,
    tx?: ITransactionContext,
  ): Promise<IEventReservationPolicy | null>;
  lockBatchesBySectorIdsForUpdate(
    sectorIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<ILockedBatchState[]>;
  lockSectorsByIdsForUpdate(
    sectorIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<ILockedSectorState[]>;
  lockSeatsByIdsForUpdate(
    seatIds: readonly string[],
    tx: ITransactionContext,
  ): Promise<ILockedSeatState[]>;
  applyInventoryUpdates(
    params: IApplyInventoryUpdatesInput,
    tx: ITransactionContext,
  ): Promise<void>;
  syncBatchWindows(now: Date): Promise<{ activatedCount: number; closedCount: number }>;
  listPublishedEventsForQueue(): Promise<
    Array<{ eventId: string; salesOpenAt: Date; maxConcurrentBuyers: number }>
  >;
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
    listPublishedEventsForQueue: async () => {
      const result = await deps.eventRepository.findPublicPaginated({
        statuses: ['PUBLISHED'],
        page: 1,
        limit: 100,
      });
      return result.items.map((event) => ({
        eventId: event.id,
        salesOpenAt: event.salesOpenAt,
        maxConcurrentBuyers: event.maxConcurrentBuyers,
      }));
    },
    findEventsByIds: async (eventIds: readonly string[]): Promise<IEventOutput[]> => {
      const rows = await deps.eventRepository.findByIds(eventIds);
      return rows.map((event) =>
        toEventOutput(event, (key: string) => deps.objectStorage.getPublicUrl(key)),
      );
    },
    findSectorsByIds: async (sectorIds: readonly string[]): Promise<ISectorOutput[]> => {
      const rows = await deps.sectorRepository.findByIds(sectorIds);
      return rows.map(toSectorOutput);
    },
    findSeatsByIds: async (seatIds: readonly string[]): Promise<ISeatOutput[]> => {
      const rows = await deps.seatRepository.findByIds(seatIds);
      return rows.map(toSeatOutput);
    },
    findEventReservationPolicy: async (
      eventId: string,
      tx?: ITransactionContext,
    ): Promise<IEventReservationPolicy | null> => {
      const event = await deps.eventRepository.findById(eventId, tx);
      if (!event) {
        return null;
      }
      return {
        id: event.id,
        organizerId: event.organizerId,
        title: event.title,
        venueName: event.venueName,
        status: event.status,
        salesOpenAt: event.salesOpenAt,
        startsAt: event.startsAt,
        transferCutoffHours: event.transferCutoffHours,
        maxTicketsPerCpf: event.maxTicketsPerCpf,
        reservationTtlSeconds: event.reservationTtlSeconds,
      };
    },
    lockBatchesBySectorIdsForUpdate: async (
      sectorIds: readonly string[],
      tx: ITransactionContext,
    ): Promise<ILockedBatchState[]> => {
      const rows = await deps.batchRepository.findBySectorIdsForUpdate(sectorIds, tx);
      return rows.map((batch) => ({
        id: batch.id,
        sectorId: batch.sectorId,
        name: batch.name,
        sortOrder: batch.sortOrder,
        priceCents: batch.price.cents,
        capacity: batch.capacity,
        reservedCount: batch.reservedCount,
        soldCount: batch.soldCount,
        status: batch.status,
        startsAt: batch.startsAt,
        endsAt: batch.endsAt,
      }));
    },
    lockSectorsByIdsForUpdate: async (
      sectorIds: readonly string[],
      tx: ITransactionContext,
    ): Promise<ILockedSectorState[]> => {
      const rows = await deps.sectorRepository.findByIdsForUpdate(sectorIds, tx);
      return rows.map((sector) => ({
        id: sector.id,
        eventId: sector.eventId,
        name: sector.name,
        kind: sector.kind,
        capacity: sector.capacity,
        halfPriceQuota: sector.halfPriceQuota,
        halfPriceReservedCount: sector.halfPriceReservedCount,
        halfPriceSoldCount: sector.halfPriceSoldCount,
      }));
    },
    lockSeatsByIdsForUpdate: async (
      seatIds: readonly string[],
      tx: ITransactionContext,
    ): Promise<ILockedSeatState[]> => {
      const rows = await deps.seatRepository.findByIdsForUpdate(seatIds, tx);
      return rows.map((seat) => ({
        id: seat.id,
        sectorId: seat.sectorId,
        code: seat.code,
        status: seat.status,
        isBlocked: seat.isBlocked,
      }));
    },
    applyInventoryUpdates: async (
      params: IApplyInventoryUpdatesInput,
      tx: ITransactionContext,
    ): Promise<void> => {
      for (const batchUpdate of params.batches) {
        const batch = await deps.batchRepository.findById(batchUpdate.id, tx);
        if (!batch) {
          continue;
        }
        const soldDelta = batchUpdate.soldCount - batch.soldCount;
        const reservedDelta = batchUpdate.reservedCount - batch.reservedCount;
        if (soldDelta > 0) {
          batch.confirmSale(soldDelta);
        } else if (soldDelta < 0) {
          batch.refundSale(Math.abs(soldDelta));
        } else if (reservedDelta > 0) {
          batch.reserve(reservedDelta);
        } else if (reservedDelta < 0) {
          batch.releaseReservation(Math.abs(reservedDelta));
        }
        if (batchUpdate.status === 'ACTIVE') {
          batch.activate();
        } else if (batchUpdate.status === 'SCHEDULED') {
          batch.schedule();
        } else if (batchUpdate.status === 'CLOSED') {
          batch.close();
        } else if (batchUpdate.status === 'SOLD_OUT') {
          batch.markSoldOut();
        }
        await deps.batchRepository.update(batch, tx);
      }

      for (const sectorUpdate of params.sectors) {
        const sector = await deps.sectorRepository.findById(sectorUpdate.id, tx);
        if (!sector) {
          continue;
        }
        const halfSoldDelta = sectorUpdate.halfPriceSoldCount - sector.halfPriceSoldCount;
        const halfReservedDelta =
          sectorUpdate.halfPriceReservedCount - sector.halfPriceReservedCount;
        if (halfSoldDelta > 0) {
          sector.confirmHalfPriceSale(halfSoldDelta);
        } else if (halfSoldDelta < 0) {
          sector.refundHalfPriceSale(Math.abs(halfSoldDelta));
        } else if (halfReservedDelta > 0) {
          sector.reserveHalfPrice(halfReservedDelta);
        } else if (halfReservedDelta < 0) {
          sector.releaseHalfPriceReservation(Math.abs(halfReservedDelta));
        }
        await deps.sectorRepository.update(sector, tx);
      }

      for (const seatUpdate of params.seatStatusUpdates) {
        if (seatUpdate.seatIds.length > 0) {
          await deps.seatRepository.updateStatuses(seatUpdate.seatIds, seatUpdate.status, tx);
        }
      }
    },
    syncBatchWindows: async (
      now: Date,
    ): Promise<{ activatedCount: number; closedCount: number }> => {
      return deps.unitOfWork.run(async (tx) => {
        const candidates = await deps.batchRepository.findAllScheduledOrActive(tx);
        let activatedCount = 0;
        let closedCount = 0;

        for (const batch of candidates) {
          if (batch.endsAt && now.getTime() > batch.endsAt.getTime() && batch.status !== 'CLOSED') {
            batch.close();
            await deps.batchRepository.update(batch, tx);
            closedCount += 1;
            continue;
          }
          if (
            batch.status === 'SCHEDULED' &&
            batch.startsAt &&
            now.getTime() >= batch.startsAt.getTime() &&
            (!batch.endsAt || now.getTime() <= batch.endsAt.getTime())
          ) {
            batch.activate();
            await deps.batchRepository.update(batch, tx);
            activatedCount += 1;
          }
        }

        return { activatedCount, closedCount };
      });
    },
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
