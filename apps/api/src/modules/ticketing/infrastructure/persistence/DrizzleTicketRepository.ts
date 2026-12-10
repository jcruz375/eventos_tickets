import { and, desc, eq, gte, inArray, ne, or } from 'drizzle-orm';
import type { Ticket } from '@/modules/ticketing/domain/entities/Ticket.js';
import type { ITicketRepository } from '@/modules/ticketing/domain/repositories/ITicketRepository.js';
import { tickets } from './schema.js';
import { TicketMapper } from './TicketMapper.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';
import type { TDrizzleDb } from '@/shared/infrastructure/database/db.js';

function resolveExecutor(db: TDrizzleDb, tx?: ITransactionContext): TDrizzleDb {
  return (tx?.client as TDrizzleDb | undefined) ?? db;
}

export class DrizzleTicketRepository implements ITicketRepository {
  public constructor(private readonly db: TDrizzleDb) {}

  public async saveMany(ticketList: readonly Ticket[], tx?: ITransactionContext): Promise<void> {
    if (ticketList.length === 0) {
      return;
    }
    const executor = resolveExecutor(this.db, tx);
    await executor.insert(tickets).values(ticketList.map(TicketMapper.toPersistence));
  }

  public async updateMany(ticketList: readonly Ticket[], tx?: ITransactionContext): Promise<void> {
    if (ticketList.length === 0) {
      return;
    }
    const executor = resolveExecutor(this.db, tx);
    for (const ticket of ticketList) {
      await executor
        .update(tickets)
        .set({
          ownerId: ticket.ownerId,
          ownerCpfHash: ticket.ownerCpfHash,
          ownerName: ticket.ownerName,
          status: ticket.status,
          totpSecretEncrypted: ticket.totpSecretEncrypted,
          transferVersion: ticket.transferVersion,
          checkedInAt: ticket.checkedInAt,
          checkedInGate: ticket.checkedInGate,
        })
        .where(eq(tickets.id, ticket.id));
    }
  }

  public async findByIdForUpdate(
    ticketId: string,
    tx: ITransactionContext,
  ): Promise<Ticket | null> {
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(tickets)
      .where(eq(tickets.id, ticketId))
      .for('update')
      .limit(1);
    const row = rows[0];
    return row ? TicketMapper.toDomain(row) : null;
  }

  public async findByOrderItemIds(
    orderItemIds: readonly string[],
    tx?: ITransactionContext,
  ): Promise<Ticket[]> {
    if (orderItemIds.length === 0) {
      return [];
    }
    const executor = resolveExecutor(this.db, tx);
    const rows = await executor
      .select()
      .from(tickets)
      .where(inArray(tickets.orderItemId, [...orderItemIds]));
    return rows.map(TicketMapper.toDomain);
  }

  public async findByOwnerId(ownerId: string): Promise<Ticket[]> {
    const rows = await this.db
      .select()
      .from(tickets)
      .where(eq(tickets.ownerId, ownerId))
      .orderBy(desc(tickets.createdAt));
    return rows.map(TicketMapper.toDomain);
  }

  public async findByEventId(eventId: string): Promise<Ticket[]> {
    const rows = await this.db
      .select()
      .from(tickets)
      .where(eq(tickets.eventId, eventId))
      .orderBy(desc(tickets.createdAt));
    return rows.map(TicketMapper.toDomain);
  }

  public async findByEventIdUpdatedSince(eventId: string, since: Date): Promise<Ticket[]> {
    const rows = await this.db
      .select()
      .from(tickets)
      .where(
        and(
          eq(tickets.eventId, eventId),
          or(
            gte(tickets.checkedInAt, since),
            gte(tickets.createdAt, since),
            ne(tickets.status, 'ACTIVE'),
          ),
        ),
      )
      .orderBy(desc(tickets.createdAt));
    return rows.map(TicketMapper.toDomain);
  }
}
