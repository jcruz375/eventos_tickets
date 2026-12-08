import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Event } from '@/modules/catalog/domain/entities/Event.js';
import { Sector } from '@/modules/catalog/domain/entities/Sector.js';
import { TicketBatch } from '@/modules/catalog/domain/entities/TicketBatch.js';
import { generateSeatMatrix } from '@/modules/catalog/domain/services/SeatMatrixGenerator.js';
import { env } from '@/shared/config/env.js';
import { createDb, createDbPool, type TDrizzleDb } from '@/shared/infrastructure/database/db.js';
import { runMigrations } from '@/shared/infrastructure/database/migrate.js';
import { DrizzleEventRepository } from './persistence/DrizzleEventRepository.js';
import { DrizzleSeatRepository } from './persistence/DrizzleSeatRepository.js';
import { DrizzleSectorRepository } from './persistence/DrizzleSectorRepository.js';
import { DrizzleTicketBatchRepository } from './persistence/DrizzleTicketBatchRepository.js';
import { events, sectors, ticketBatches } from './persistence/schema.js';

describe('catalog persistence (PostgreSQL real)', () => {
  let pool: Pool;
  let db: TDrizzleDb;
  const createdEventIds: string[] = [];

  beforeAll(async () => {
    await runMigrations(env.DATABASE_URL);
    pool = createDbPool(env.DATABASE_URL);
    db = createDb(pool);
  });

  afterAll(async () => {
    for (const eventId of createdEventIds) {
      await db.delete(events).where(eq(events.id, eventId));
    }
    await pool.end();
  });

  it('persists event, sectors, seat matrix and ticket batches and enforces CHECK constraints', async () => {
    const eventRepo = new DrizzleEventRepository(db);
    const sectorRepo = new DrizzleSectorRepository(db);
    const seatRepo = new DrizzleSeatRepository(db);
    const batchRepo = new DrizzleTicketBatchRepository(db);

    const event = Event.create({
      organizerId: randomUUID(),
      title: `Integration Event ${Date.now()}`,
      venueName: 'Auditório Central',
      salesOpenAt: new Date('2026-06-01T12:00:00.000Z'),
      startsAt: new Date('2026-07-01T20:00:00.000Z'),
    });
    createdEventIds.push(event.id);
    await eventRepo.save(event);

    const sector = Sector.create({
      eventId: event.id,
      name: 'Cadeira Numerada',
      kind: 'SEATED',
      capacity: 4,
      svgShape: { kind: 'RECT', x: 100, y: 100, width: 200, height: 120 },
    });
    await sectorRepo.save(sector);

    const matrix = generateSeatMatrix(sector.id, {
      rows: ['A', 'B'],
      cols: 2,
      aisleAfterCols: [],
      aisleAfterRows: [],
      blockedCodes: ['B2'],
    });
    sector.applySeatMatrix(matrix.normalizedConfig, matrix.activeCapacity);
    await seatRepo.replaceSectorSeats(sector.id, matrix.seats);
    await sectorRepo.update(sector);

    const batch = TicketBatch.create({
      sectorId: sector.id,
      name: '1º Lote',
      sortOrder: 1,
      priceCents: 12000,
      capacity: 3,
    });
    await batchRepo.save(batch);

    const loadedSectors = await sectorRepo.findByEventIds([event.id]);
    expect(loadedSectors).toHaveLength(1);
    expect(loadedSectors[0]?.capacity).toBe(3);
    expect(loadedSectors[0]?.halfPriceQuota).toBe(1);

    const loadedSeats = await seatRepo.findBySectorIds([sector.id]);
    expect(loadedSeats).toHaveLength(4);

    await expect(
      db.update(ticketBatches).set({ reservedCount: 4 }).where(eq(ticketBatches.id, batch.id)),
    ).rejects.toThrow();

    await expect(
      db.update(sectors).set({ halfPriceReservedCount: 2 }).where(eq(sectors.id, sector.id)),
    ).rejects.toThrow();
  });
});
