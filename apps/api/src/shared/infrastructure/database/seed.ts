import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eq } from 'drizzle-orm';
import { Event } from '@/modules/catalog/domain/entities/Event.js';
import { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import { generateSeatMatrix } from '@/modules/catalog/domain/services/SeatMatrixGenerator.js';
import { DrizzleEventRepository } from '@/modules/catalog/infrastructure/persistence/DrizzleEventRepository.js';
import { DrizzleSeatRepository } from '@/modules/catalog/infrastructure/persistence/DrizzleSeatRepository.js';
import { DrizzleSectorRepository } from '@/modules/catalog/infrastructure/persistence/DrizzleSectorRepository.js';
import { DrizzleTicketBatchRepository } from '@/modules/catalog/infrastructure/persistence/DrizzleTicketBatchRepository.js';
import { User } from '@/modules/identity/domain/entities/User.js';
import { Cpf } from '@/modules/identity/domain/value-objects/Cpf.js';
import { Email } from '@/modules/identity/domain/value-objects/Email.js';
import { Argon2PasswordHasher } from '@/modules/identity/infrastructure/crypto/Argon2PasswordHasher.js';
import { CpfProtectionService } from '@/modules/identity/infrastructure/crypto/CpfProtectionService.js';
import { DrizzleUserRepository } from '@/modules/identity/infrastructure/persistence/DrizzleUserRepository.js';
import { users } from '@/modules/identity/infrastructure/persistence/schema.js';
import { env } from '@/shared/config/env.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';
import { triggerApiReload } from '@/shared/infrastructure/database/reloadTrigger.js';
import { logger } from '@/shared/infrastructure/logger/logger.js';

async function ensureOrganizerUser(db: ReturnType<typeof createDb>): Promise<string> {
  const email = 'organizador@eventos.dev';
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing[0]) {
    return existing[0].id;
  }

  const userRepository = new DrizzleUserRepository(db);
  const passwordHasher = new Argon2PasswordHasher();
  const cpfProtection = new CpfProtectionService(env.CPF_ENCRYPTION_KEY, env.CPF_HASH_PEPPER);

  const cpf = Cpf.create('52998224725');
  const protectedCpf = cpfProtection.protect(cpf);
  const passwordHash = await passwordHasher.hash('Organizador123!');
  const user = User.create({
    name: 'Organizador Demo',
    email: Email.create(email),
    cpfEncrypted: protectedCpf.encrypted,
    cpfHash: protectedCpf.hash,
    cpfMasked: protectedCpf.masked,
    passwordHash,
    role: 'ORGANIZER',
  });

  await userRepository.save(user);
  return user.id;
}

export async function runSeed(databaseUrl: string = env.DATABASE_URL): Promise<void> {
  const pool = createDbPool(databaseUrl);
  const db = createDb(pool);

  try {
    const organizerId = await ensureOrganizerUser(db);
    const eventRepo = new DrizzleEventRepository(db);
    const sectorRepo = new DrizzleSectorRepository(db);
    const seatRepo = new DrizzleSeatRepository(db);
    const batchRepo = new DrizzleTicketBatchRepository(db);

    const festivalSlug = 'festival-de-verao-2026';
    if (!(await eventRepo.findBySlug(festivalSlug))) {
      const festival = Event.create({
        organizerId,
        title: 'Festival de Verão 2026',
        slug: festivalSlug,
        description:
          'Três setores completos: Pista, Camarote e Cadeira Numerada com mapa em 2 níveis.',
        venueName: 'Arena Parque Central',
        salesOpenAt: new Date('2026-06-01T12:00:00.000Z'),
        startsAt: new Date('2026-08-15T20:00:00.000Z'),
        maxTicketsPerCpf: 4,
      });
      festival.publish();
      await eventRepo.save(festival);

      const pista = Sector.create({
        eventId: festival.id,
        name: 'Pista',
        kind: 'GENERAL_ADMISSION',
        capacity: 500,
        svgShape: { kind: 'RECT', x: 140, y: 120, width: 520, height: 140 },
      });
      await sectorRepo.save(pista);
      await batchRepo.save(
        TicketBatch.create({
          sectorId: pista.id,
          name: '1º Lote',
          sortOrder: 1,
          priceCents: 12000,
          capacity: 250,
        }),
      );
      await batchRepo.save(
        TicketBatch.create({
          sectorId: pista.id,
          name: '2º Lote',
          sortOrder: 2,
          priceCents: 16000,
          capacity: 250,
        }),
      );

      const camarote = Sector.create({
        eventId: festival.id,
        name: 'Camarote',
        kind: 'GENERAL_ADMISSION',
        capacity: 100,
        svgShape: { kind: 'RECT', x: 60, y: 290, width: 220, height: 150 },
      });
      await sectorRepo.save(camarote);
      await batchRepo.save(
        TicketBatch.create({
          sectorId: camarote.id,
          name: 'Lote Único VIP',
          sortOrder: 1,
          priceCents: 35000,
          capacity: 100,
        }),
      );

      const cadeira = Sector.create({
        eventId: festival.id,
        name: 'Cadeira Numerada',
        kind: 'SEATED',
        capacity: 24,
        svgShape: { kind: 'RECT', x: 320, y: 290, width: 420, height: 150 },
      });
      const matrix = generateSeatMatrix(cadeira.id, {
        rows: ['A', 'B', 'C', 'D'],
        cols: 6,
        aisleAfterCols: [3],
        aisleAfterRows: [],
        blockedCodes: ['D1', 'D6'],
      });
      cadeira.applySeatMatrix(matrix.normalizedConfig, matrix.activeCapacity);
      await sectorRepo.save(cadeira);
      await seatRepo.replaceSectorSeats(cadeira.id, matrix.seats);
      await batchRepo.save(
        TicketBatch.create({
          sectorId: cadeira.id,
          name: '1º Lote Plateia',
          sortOrder: 1,
          priceCents: 22000,
          capacity: matrix.activeCapacity,
        }),
      );
    }

    const sinfonicaSlug = 'turne-sinfonica-nacional';
    if (!(await eventRepo.findBySlug(sinfonicaSlug))) {
      const sinfonica = Event.create({
        organizerId,
        title: 'Turnê Sinfônica Nacional',
        slug: sinfonicaSlug,
        description: 'Concerto especial com orquestra completa e assentos numerados.',
        venueName: 'Teatro Municipal',
        salesOpenAt: new Date('2026-06-10T10:00:00.000Z'),
        startsAt: new Date('2026-09-05T19:30:00.000Z'),
        maxTicketsPerCpf: 6,
      });
      sinfonica.publish();
      await eventRepo.save(sinfonica);

      const plateia = Sector.create({
        eventId: sinfonica.id,
        name: 'Plateia VIP',
        kind: 'SEATED',
        capacity: 20,
        svgShape: { kind: 'RECT', x: 180, y: 120, width: 440, height: 180 },
      });
      const matrix = generateSeatMatrix(plateia.id, {
        rows: ['A', 'B', 'C'],
        cols: 6,
        aisleAfterCols: [3],
        aisleAfterRows: ['B'],
        blockedCodes: [],
      });
      plateia.applySeatMatrix(matrix.normalizedConfig, matrix.activeCapacity);
      await sectorRepo.save(plateia);
      await seatRepo.replaceSectorSeats(plateia.id, matrix.seats);
      await batchRepo.save(
        TicketBatch.create({
          sectorId: plateia.id,
          name: '1º Lote',
          sortOrder: 1,
          priceCents: 28000,
          capacity: matrix.activeCapacity,
        }),
      );
    }

    const sunsetSlug = 'arena-eletronica-sunset';
    if (!(await eventRepo.findBySlug(sunsetSlug))) {
      const sunset = Event.create({
        organizerId,
        title: 'Arena Eletrônica Sunset',
        slug: sunsetSlug,
        description: 'Line-up internacional ao pôr do sol.',
        venueName: 'Pier Mauá',
        salesOpenAt: new Date('2026-06-15T14:00:00.000Z'),
        startsAt: new Date('2026-09-20T16:00:00.000Z'),
        maxTicketsPerCpf: 4,
      });
      sunset.publish();
      await eventRepo.save(sunset);

      const pista = Sector.create({
        eventId: sunset.id,
        name: 'Pista',
        kind: 'GENERAL_ADMISSION',
        capacity: 800,
        svgShape: { kind: 'RECT', x: 140, y: 120, width: 520, height: 220 },
      });
      await sectorRepo.save(pista);
      await batchRepo.save(
        TicketBatch.create({
          sectorId: pista.id,
          name: 'Early Bird',
          sortOrder: 1,
          priceCents: 9500,
          capacity: 300,
        }),
      );
    }

    logger.info('Seed completed successfully');
  } finally {
    await pool.end();
  }
}

const isCli =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isCli) {
  runSeed(env.DATABASE_URL)
    .then(async (): Promise<void> => {
      const reloadResult = await triggerApiReload(env.API_PORT);
      if (reloadResult.reloaded) {
        logger.info('Running API reloaded without container restart');
      }
    })
    .catch((error: unknown): void => {
      logger.error({ err: error }, 'Seed failed');
      process.exit(1);
    });
}
