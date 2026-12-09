import type { Payment } from '@/modules/payments/domain/entities/Payment.js';
import type { IPaymentRepository } from '@/modules/payments/domain/repositories/IPaymentRepository.js';

export class InMemoryPaymentRepository implements IPaymentRepository {
  private readonly items = new Map<string, Payment>();

  public async save(payment: Payment): Promise<void> {
    this.items.set(payment.id, payment);
  }

  public async update(payment: Payment): Promise<void> {
    this.items.set(payment.id, payment);
  }

  public async findById(id: string): Promise<Payment | null> {
    return this.items.get(id) ?? null;
  }

  public async findByExternalIdForUpdate(externalId: string): Promise<Payment | null> {
    for (const payment of this.items.values()) {
      if (payment.externalId === externalId) {
        return payment;
      }
    }
    return null;
  }

  public async findLatestByOrderId(orderId: string): Promise<Payment | null> {
    const matching = Array.from(this.items.values())
      .filter((payment) => payment.orderId === orderId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return matching[0] ?? null;
  }

  public async findApprovedByOrderIdForUpdate(orderId: string): Promise<Payment | null> {
    const matching = Array.from(this.items.values())
      .filter((payment) => payment.orderId === orderId && payment.status === 'APPROVED')
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return matching[0] ?? null;
  }

  public async findLatestByOrderIds(orderIds: readonly string[]): Promise<Payment[]> {
    const idSet = new Set(orderIds);
    const latestByOrder = new Map<string, Payment>();
    const sorted = Array.from(this.items.values())
      .filter((p) => idSet.has(p.orderId))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    for (const payment of sorted) {
      if (!latestByOrder.has(payment.orderId)) {
        latestByOrder.set(payment.orderId, payment);
      }
    }
    return Array.from(latestByOrder.values());
  }

  public listAll(): Payment[] {
    return Array.from(this.items.values());
  }
}
