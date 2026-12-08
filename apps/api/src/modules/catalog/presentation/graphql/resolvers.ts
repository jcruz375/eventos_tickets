import type { IResolvers } from '@graphql-tools/utils';
import type {
  IEventConnectionOutput,
  IEventOutput,
  ISeatOutput,
  ISectorOutput,
  ITicketBatchOutput,
} from '@/modules/catalog/application/dtos/types.js';
import type { CreateEventUseCase } from '@/modules/catalog/application/use-cases/CreateEventUseCase.js';
import type { CreateSectorUseCase } from '@/modules/catalog/application/use-cases/CreateSectorUseCase.js';
import type { CreateTicketBatchUseCase } from '@/modules/catalog/application/use-cases/CreateTicketBatchUseCase.js';
import type { DeleteSectorUseCase } from '@/modules/catalog/application/use-cases/DeleteSectorUseCase.js';
import type { DeleteTicketBatchUseCase } from '@/modules/catalog/application/use-cases/DeleteTicketBatchUseCase.js';
import type { GenerateSectorSeatsUseCase } from '@/modules/catalog/application/use-cases/GenerateSectorSeatsUseCase.js';
import type { GetEventByIdUseCase } from '@/modules/catalog/application/use-cases/GetEventByIdUseCase.js';
import type { GetEventBySlugUseCase } from '@/modules/catalog/application/use-cases/GetEventBySlugUseCase.js';
import type { ListOrganizerEventsUseCase } from '@/modules/catalog/application/use-cases/ListOrganizerEventsUseCase.js';
import type { ListPublicEventsUseCase } from '@/modules/catalog/application/use-cases/ListPublicEventsUseCase.js';
import type { PublishEventUseCase } from '@/modules/catalog/application/use-cases/PublishEventUseCase.js';
import type { UpdateEventUseCase } from '@/modules/catalog/application/use-cases/UpdateEventUseCase.js';
import type { UpdateSectorUseCase } from '@/modules/catalog/application/use-cases/UpdateSectorUseCase.js';
import type { UpdateTicketBatchUseCase } from '@/modules/catalog/application/use-cases/UpdateTicketBatchUseCase.js';
import {
  createEventSchema,
  createSectorSchema,
  createTicketBatchSchema,
  gridConfigSchema,
  updateEventSchema,
  updateSectorSchema,
  updateTicketBatchSchema,
} from '@/modules/catalog/presentation/validators/catalogValidators.js';
import type { IGraphQLContext } from '@/shared/presentation/graphql/context.js';
import { requireRole } from '@/shared/presentation/graphql/guards.js';

export interface ICatalogUseCases {
  listPublicEvents: ListPublicEventsUseCase;
  listOrganizerEvents: ListOrganizerEventsUseCase;
  getEventBySlug: GetEventBySlugUseCase;
  getEventById: GetEventByIdUseCase;
  createEvent: CreateEventUseCase;
  updateEvent: UpdateEventUseCase;
  publishEvent: PublishEventUseCase;
  createSector: CreateSectorUseCase;
  updateSector: UpdateSectorUseCase;
  deleteSector: DeleteSectorUseCase;
  generateSectorSeats: GenerateSectorSeatsUseCase;
  createTicketBatch: CreateTicketBatchUseCase;
  updateTicketBatch: UpdateTicketBatchUseCase;
  deleteTicketBatch: DeleteTicketBatchUseCase;
}

interface ISectorAvailabilitySummary {
  totalCapacity: number;
  availableCount: number;
  reservedCount: number;
  soldCount: number;
  halfPriceQuota: number;
  halfPriceAvailableCount: number;
  status: 'AVAILABLE' | 'LOW' | 'SOLD_OUT';
}

const LOW_AVAILABILITY_RATIO = 0.2;

function computeSectorAvailability(
  sector: ISectorOutput,
  batches: readonly ITicketBatchOutput[],
  seats: readonly ISeatOutput[],
): ISectorAvailabilitySummary {
  let reservedCount = 0;
  let soldCount = 0;
  let availableCount = 0;

  if (sector.kind === 'SEATED' && seats.length > 0) {
    for (const seat of seats) {
      if (seat.status === 'AVAILABLE') {
        availableCount += 1;
      } else if (seat.status === 'RESERVED') {
        reservedCount += 1;
      } else if (seat.status === 'SOLD') {
        soldCount += 1;
      }
    }
  } else {
    for (const batch of batches) {
      reservedCount += batch.reservedCount;
      soldCount += batch.soldCount;
    }
    availableCount = Math.max(0, sector.capacity - reservedCount - soldCount);
  }

  const halfPriceAvailableCount = Math.max(
    0,
    sector.halfPriceQuota - sector.halfPriceReservedCount - sector.halfPriceSoldCount,
  );

  let status: 'AVAILABLE' | 'LOW' | 'SOLD_OUT' = 'AVAILABLE';
  if (availableCount === 0) {
    status = 'SOLD_OUT';
  } else if (availableCount / Math.max(1, sector.capacity) <= LOW_AVAILABILITY_RATIO) {
    status = 'LOW';
  }

  return {
    totalCapacity: sector.capacity,
    availableCount,
    reservedCount,
    soldCount,
    halfPriceQuota: sector.halfPriceQuota,
    halfPriceAvailableCount,
    status,
  };
}

export function createCatalogResolvers(
  useCases: ICatalogUseCases,
): IResolvers<unknown, IGraphQLContext> {
  return {
    Query: {
      events: async (
        _parent: unknown,
        args: { filter?: { search?: string } | null; page?: number | null; limit?: number | null },
      ): Promise<IEventConnectionOutput> =>
        useCases.listPublicEvents.execute({
          search: args.filter?.search,
          page: args.page ?? undefined,
          limit: args.limit ?? undefined,
        }),

      event: async (
        _parent: unknown,
        args: { slug: string },
        context: IGraphQLContext,
      ): Promise<IEventOutput | null> =>
        useCases.getEventBySlug.execute({
          slug: args.slug,
          requesterId: context.user?.userId ?? null,
        }),

      eventById: async (
        _parent: unknown,
        args: { id: string },
        context: IGraphQLContext,
      ): Promise<IEventOutput | null> => {
        const user = requireRole(context, ['ORGANIZER']);
        return useCases.getEventById.execute({
          eventId: args.id,
          organizerId: user.userId,
        });
      },

      myEvents: async (
        _parent: unknown,
        args: { page?: number | null; limit?: number | null },
        context: IGraphQLContext,
      ): Promise<IEventConnectionOutput> => {
        const user = requireRole(context, ['ORGANIZER']);
        return useCases.listOrganizerEvents.execute({
          organizerId: user.userId,
          page: args.page ?? undefined,
          limit: args.limit ?? undefined,
        });
      },
    },

    Mutation: {
      createEvent: async (
        _parent: unknown,
        args: { input: unknown },
        context: IGraphQLContext,
      ): Promise<IEventOutput> => {
        const user = requireRole(context, ['ORGANIZER']);
        const parsed = createEventSchema.parse(args.input);
        return useCases.createEvent.execute({
          organizerId: user.userId,
          ...parsed,
        });
      },

      updateEvent: async (
        _parent: unknown,
        args: { id: string; input: unknown },
        context: IGraphQLContext,
      ): Promise<IEventOutput> => {
        const user = requireRole(context, ['ORGANIZER']);
        const parsed = updateEventSchema.parse(args.input);
        return useCases.updateEvent.execute({
          eventId: args.id,
          organizerId: user.userId,
          ...parsed,
        });
      },

      publishEvent: async (
        _parent: unknown,
        args: { id: string },
        context: IGraphQLContext,
      ): Promise<IEventOutput> => {
        const user = requireRole(context, ['ORGANIZER']);
        return useCases.publishEvent.execute({
          eventId: args.id,
          organizerId: user.userId,
        });
      },

      createSector: async (
        _parent: unknown,
        args: { input: unknown },
        context: IGraphQLContext,
      ): Promise<ISectorOutput> => {
        const user = requireRole(context, ['ORGANIZER']);
        const parsed = createSectorSchema.parse(args.input);
        return useCases.createSector.execute({
          organizerId: user.userId,
          ...parsed,
        });
      },

      updateSector: async (
        _parent: unknown,
        args: { id: string; input: unknown },
        context: IGraphQLContext,
      ): Promise<ISectorOutput> => {
        const user = requireRole(context, ['ORGANIZER']);
        const parsed = updateSectorSchema.parse(args.input);
        return useCases.updateSector.execute({
          sectorId: args.id,
          organizerId: user.userId,
          ...parsed,
        });
      },

      deleteSector: async (
        _parent: unknown,
        args: { id: string },
        context: IGraphQLContext,
      ): Promise<boolean> => {
        const user = requireRole(context, ['ORGANIZER']);
        return useCases.deleteSector.execute({
          sectorId: args.id,
          organizerId: user.userId,
        });
      },

      generateSectorSeats: async (
        _parent: unknown,
        args: { sectorId: string; gridConfig: unknown },
        context: IGraphQLContext,
      ): Promise<ISectorOutput> => {
        const user = requireRole(context, ['ORGANIZER']);
        const parsed = gridConfigSchema.parse(args.gridConfig);
        return useCases.generateSectorSeats.execute({
          sectorId: args.sectorId,
          organizerId: user.userId,
          gridConfig: parsed,
        });
      },

      createTicketBatch: async (
        _parent: unknown,
        args: { input: unknown },
        context: IGraphQLContext,
      ): Promise<ITicketBatchOutput> => {
        const user = requireRole(context, ['ORGANIZER']);
        const parsed = createTicketBatchSchema.parse(args.input);
        return useCases.createTicketBatch.execute({
          organizerId: user.userId,
          ...parsed,
        });
      },

      updateTicketBatch: async (
        _parent: unknown,
        args: { id: string; input: unknown },
        context: IGraphQLContext,
      ): Promise<ITicketBatchOutput> => {
        const user = requireRole(context, ['ORGANIZER']);
        const parsed = updateTicketBatchSchema.parse(args.input);
        return useCases.updateTicketBatch.execute({
          batchId: args.id,
          organizerId: user.userId,
          ...parsed,
        });
      },

      deleteTicketBatch: async (
        _parent: unknown,
        args: { id: string },
        context: IGraphQLContext,
      ): Promise<boolean> => {
        const user = requireRole(context, ['ORGANIZER']);
        return useCases.deleteTicketBatch.execute({
          batchId: args.id,
          organizerId: user.userId,
        });
      },
    },

    Event: {
      sectors: async (
        parent: IEventOutput,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<ISectorOutput[]> => context.loaders.catalog.sectorsByEventId.load(parent.id),
    },

    Sector: {
      batches: async (
        parent: ISectorOutput,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<ITicketBatchOutput[]> => context.loaders.catalog.batchesBySectorId.load(parent.id),

      seats: async (
        parent: ISectorOutput,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<ISeatOutput[]> => context.loaders.catalog.seatsBySectorId.load(parent.id),

      availabilitySummary: async (
        parent: ISectorOutput,
        _args: unknown,
        context: IGraphQLContext,
      ): Promise<ISectorAvailabilitySummary> => {
        const [batches, seats] = await Promise.all([
          context.loaders.catalog.batchesBySectorId.load(parent.id),
          parent.kind === 'SEATED'
            ? context.loaders.catalog.seatsBySectorId.load(parent.id)
            : Promise.resolve([]),
        ]);
        return computeSectorAvailability(parent, batches, seats);
      },
    },
  };
}
