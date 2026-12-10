import { and, desc, eq } from 'drizzle-orm';
import {
  FraudSignal,
  type FraudSignalStatus,
  type FraudSignalType,
} from '@/modules/antifraud/domain/entities/FraudSignal.js';
import type { IFraudSignalRepository } from '@/modules/antifraud/domain/repositories/IFraudSignalRepository.js';
import { fraudSignals } from '@/modules/antifraud/infrastructure/persistence/schema.js';
import type { DrizzleDb } from '@/shared/infrastructure/database/db.js';

export class DrizzleFraudSignalRepository implements IFraudSignalRepository {
  constructor(private readonly db: DrizzleDb) {}

  public async save(signal: FraudSignal): Promise<void> {
    await this.db
      .insert(fraudSignals)
      .values({
        id: signal.props.id,
        orderId: signal.props.orderId,
        userId: signal.props.userId,
        eventId: signal.props.eventId,
        signalType: signal.props.signalType,
        score: signal.props.score,
        detailsJson: signal.props.details,
        status: signal.props.status,
        createdAt: signal.props.createdAt,
        reviewedAt: signal.props.reviewedAt,
        reviewedBy: signal.props.reviewedBy,
      })
      .onConflictDoUpdate({
        target: fraudSignals.id,
        set: {
          status: signal.props.status,
          reviewedAt: signal.props.reviewedAt,
          reviewedBy: signal.props.reviewedBy,
        },
      });
  }

  public async findById(id: string): Promise<FraudSignal | null> {
    const [row] = await this.db.select().from(fraudSignals).where(eq(fraudSignals.id, id)).limit(1);
    return row ? this.toDomain(row) : null;
  }

  public async listByEvent(eventId: string, status?: FraudSignalStatus): Promise<FraudSignal[]> {
    const conditions = status
      ? and(eq(fraudSignals.eventId, eventId), eq(fraudSignals.status, status))
      : eq(fraudSignals.eventId, eventId);

    const rows = await this.db
      .select()
      .from(fraudSignals)
      .where(conditions)
      .orderBy(desc(fraudSignals.createdAt));

    return rows.map((row) => this.toDomain(row));
  }

  private toDomain(row: typeof fraudSignals.$inferSelect): FraudSignal {
    return new FraudSignal({
      id: row.id,
      orderId: row.orderId,
      userId: row.userId,
      eventId: row.eventId,
      signalType: row.signalType as FraudSignalType,
      score: row.score,
      details: row.detailsJson ?? {},
      status: row.status as FraudSignalStatus,
      createdAt: row.createdAt,
      reviewedAt: row.reviewedAt,
      reviewedBy: row.reviewedBy,
    });
  }
}
