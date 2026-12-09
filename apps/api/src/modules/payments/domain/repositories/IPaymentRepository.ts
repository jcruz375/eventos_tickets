import type { Payment } from '@/modules/payments/domain/entities/Payment.js';
import type { ITransactionContext } from '@/shared/application/IUnitOfWork.js';

export interface IPaymentRepository {
  save(payment: Payment, tx?: ITransactionContext): Promise<void>;
  update(payment: Payment, tx?: ITransactionContext): Promise<void>;
  findById(id: string, tx?: ITransactionContext): Promise<Payment | null>;
  findByExternalIdForUpdate(externalId: string, tx: ITransactionContext): Promise<Payment | null>;
  findLatestByOrderId(orderId: string, tx?: ITransactionContext): Promise<Payment | null>;
  findApprovedByOrderIdForUpdate(orderId: string, tx: ITransactionContext): Promise<Payment | null>;
  findLatestByOrderIds(orderIds: readonly string[]): Promise<Payment[]>;
}
