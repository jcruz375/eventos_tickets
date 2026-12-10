import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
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
import { env } from '@/shared/config/env.js';
import { createDb, createDbPool } from '@/shared/infrastructure/database/db.js';

const TABLES_TO_TRUNCATE = [
  'fraud_signals',
  'checkin_logs',
  'ticket_transfers',
  'tickets',
  'order_items',
  'orders',
  'event_cpf_quotas',
  'payments',
  'outbox_events',
  'waiting_room_announcements',
  'seats',
  'ticket_batches',
  'sectors',
  'events',
  'users',
];

export async function runLoadtestSeed(databaseUrl: string = env.DATABASE_URL): Promise<void> {
  const pool = createDbPool(databaseUrl);
  const db = createDb(pool);

  try {
    for (const table of TABLES_TO_TRUNCATE) {
      await db.execute(
        sql.raw(`DO $$ BEGIN
          IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = '${table}') THEN
            EXECUTE 'TRUNCATE TABLE "${table}" CASCADE';
          END IF;
        END $$;`),
      );
    }

    const userRepository = new DrizzleUserRepository(db);
    const passwordHasher = new Argon2PasswordHasher();
    const cpfProtection = new CpfProtectionService(env.CPF_ENCRYPTION_KEY, env.CPF_HASH_PEPPER);

    const cpf = Cpf.create('52998224725');
    const protectedCpf = cpfProtection.protect(cpf);
    const passwordHash = await passwordHasher.hash('Organizador123!');
    const organizer = User.create({
      name: 'Organizador Demo',
      email: Email.create('organizador@eventos.dev'),
      cpfEncrypted: protectedCpf.encrypted,
      cpfHash: protectedCpf.hash,
      cpfMasked: protectedCpf.masked,
      passwordHash,
      role: 'ORGANIZER',
    });
    await userRepository.save(organizer);

    const eventRepo = new DrizzleEventRepository(db);
    const sectorRepo = new DrizzleSectorRepository(db);
    const seatRepo = new DrizzleSeatRepository(db);
    const batchRepo = new DrizzleTicketBatchRepository(db);

    const festival = Event.create({
      organizerId: organizer.id,
      title: 'Festival de Carga 2026',
      slug: 'festival-de-carga-2026',
      description: 'Evento único para validação em tempo real de observabilidade e teste de carga.',
      venueName: 'Arena Parque Central',
      salesOpenAt: new Date(Date.now() - 60_000),
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      maxTicketsPerCpf: 4,
    });
    festival.publish();
    await eventRepo.save(festival);

    const sector = Sector.create({
      eventId: festival.id,
      name: 'Plateia A',
      kind: 'SEATED',
      capacity: 50,
      svgShape: { kind: 'RECT', x: 140, y: 120, width: 520, height: 140 },
    });
    const matrix = generateSeatMatrix(sector.id, {
      rows: ['A', 'B', 'C', 'D', 'E'],
      cols: 10,
      aisleAfterCols: [5],
      aisleAfterRows: [],
      blockedCodes: [],
    });
    sector.applySeatMatrix(matrix.normalizedConfig, matrix.activeCapacity);
    await sectorRepo.save(sector);
    await seatRepo.replaceSectorSeats(sector.id, matrix.seats);

    const batch = TicketBatch.create({
      sectorId: sector.id,
      name: 'Lote 1',
      priceCents: 15000,
      capacity: matrix.activeCapacity,
      sortOrder: 1,
    });
    await batchRepo.save(batch);

    const firstSeatId = matrix.seats[0]?.id ?? '';

    const buyerPasswordHash = await passwordHasher.hash('Comprador123!');
    const calcDigit = (base: number[]): number => {
      const sum = base.reduce((acc, d, idx) => acc + d * (base.length + 1 - idx), 0);
      const rem = sum % 11;
      return rem < 2 ? 0 : 11 - rem;
    };

    for (let i = 1; i <= 50; i += 1) {
      const baseDigits = String(100000000 + i)
        .padStart(9, '0')
        .split('')
        .map(Number);
      const d1 = calcDigit(baseDigits);
      const d2 = calcDigit([...baseDigits, d1]);
      const rawCpf = [...baseDigits, d1, d2].join('');
      const buyerCpf = Cpf.create(rawCpf);
      const buyerProtectedCpf = cpfProtection.protect(buyerCpf);

      const buyer = User.create({
        name: `Comprador ${i}`,
        email: Email.create(`comprador${i}@eventos.dev`),
        cpfEncrypted: buyerProtectedCpf.encrypted,
        cpfHash: buyerProtectedCpf.hash,
        cpfMasked: buyerProtectedCpf.masked,
        passwordHash: buyerPasswordHash,
        role: 'BUYER',
      });
      await userRepository.save(buyer);
    }

    process.stdout.write('\n=== Loadtest Seed Concluído ===\n');
    process.stdout.write('Organizador: organizador@eventos.dev / Organizador123!\n');
    process.stdout.write(
      'Compradores: comprador1@eventos.dev .. comprador50@eventos.dev / Comprador123!\n',
    );
    process.stdout.write(`EVENT_ID=${festival.id}\n`);
    process.stdout.write(`SEAT_ID=${firstSeatId}\n`);
    process.stdout.write('===============================\n\n');
  } finally {
    await pool.end();
  }
}

const isCli =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isCli) {
  runLoadtestSeed().catch((error: unknown): void => {
    process.stderr.write(`Loadtest seed failed: ${String(error)}\n`);
    process.exit(1);
  });
}
