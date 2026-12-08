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
import { FakeObjectStorageService } from './FakeObjectStorageService.js';
import { InMemoryEventRepository } from './InMemoryEventRepository.js';
import { InMemorySeatRepository } from './InMemorySeatRepository.js';
import { InMemorySectorRepository } from './InMemorySectorRepository.js';
import { InMemoryTicketBatchRepository } from './InMemoryTicketBatchRepository.js';
import { InMemoryUnitOfWork } from './InMemoryUnitOfWork.js';

export interface ICatalogHarness {
  eventRepository: InMemoryEventRepository;
  sectorRepository: InMemorySectorRepository;
  seatRepository: InMemorySeatRepository;
  batchRepository: InMemoryTicketBatchRepository;
  objectStorage: FakeObjectStorageService;
  unitOfWork: InMemoryUnitOfWork;
  createEvent: CreateEventUseCase;
  updateEvent: UpdateEventUseCase;
  publishEvent: PublishEventUseCase;
  listPublicEvents: ListPublicEventsUseCase;
  listOrganizerEvents: ListOrganizerEventsUseCase;
  getEventBySlug: GetEventBySlugUseCase;
  getEventById: GetEventByIdUseCase;
  createSector: CreateSectorUseCase;
  updateSector: UpdateSectorUseCase;
  deleteSector: DeleteSectorUseCase;
  generateSectorSeats: GenerateSectorSeatsUseCase;
  createTicketBatch: CreateTicketBatchUseCase;
  updateTicketBatch: UpdateTicketBatchUseCase;
  deleteTicketBatch: DeleteTicketBatchUseCase;
}

export function makeCatalogHarness(): ICatalogHarness {
  const eventRepository = new InMemoryEventRepository();
  const sectorRepository = new InMemorySectorRepository();
  const seatRepository = new InMemorySeatRepository();
  const batchRepository = new InMemoryTicketBatchRepository();
  const objectStorage = new FakeObjectStorageService();
  const unitOfWork = new InMemoryUnitOfWork();

  return {
    eventRepository,
    sectorRepository,
    seatRepository,
    batchRepository,
    objectStorage,
    unitOfWork,
    createEvent: new CreateEventUseCase(eventRepository, objectStorage),
    updateEvent: new UpdateEventUseCase(eventRepository, objectStorage),
    publishEvent: new PublishEventUseCase(
      eventRepository,
      sectorRepository,
      batchRepository,
      objectStorage,
    ),
    listPublicEvents: new ListPublicEventsUseCase(eventRepository, objectStorage),
    listOrganizerEvents: new ListOrganizerEventsUseCase(eventRepository, objectStorage),
    getEventBySlug: new GetEventBySlugUseCase(eventRepository, objectStorage),
    getEventById: new GetEventByIdUseCase(eventRepository, objectStorage),
    createSector: new CreateSectorUseCase(eventRepository, sectorRepository),
    updateSector: new UpdateSectorUseCase(eventRepository, sectorRepository, batchRepository),
    deleteSector: new DeleteSectorUseCase(eventRepository, sectorRepository, seatRepository),
    generateSectorSeats: new GenerateSectorSeatsUseCase(
      eventRepository,
      sectorRepository,
      seatRepository,
      batchRepository,
      unitOfWork,
    ),
    createTicketBatch: new CreateTicketBatchUseCase(
      eventRepository,
      sectorRepository,
      batchRepository,
    ),
    updateTicketBatch: new UpdateTicketBatchUseCase(
      eventRepository,
      sectorRepository,
      batchRepository,
    ),
    deleteTicketBatch: new DeleteTicketBatchUseCase(
      eventRepository,
      sectorRepository,
      batchRepository,
    ),
  };
}
