import type { TPaymentMethod, TPaymentStatus } from '@/modules/payments/domain/constants.js';
import { Payment } from '@/modules/payments/domain/entities/Payment.js';
import type { TNewPaymentRow, TPaymentRow } from './schema.js';

export class PaymentMapper {
  public static toDomain(row: TPaymentRow): Payment {
    return Payment.reconstitute(
      {
        orderId: row.orderId,
        method: row.method as TPaymentMethod,
        status: row.status as TPaymentStatus,
        amountCents: row.amountCents,
        externalId: row.externalId,
        failureReason: row.failureReason,
        metadataJson: row.metadataJson ?? {},
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      },
      row.id,
    );
  }

  public static toPersistence(payment: Payment): TNewPaymentRow {
    return {
      id: payment.id,
      orderId: payment.orderId,
      method: payment.method,
      status: payment.status,
      amountCents: payment.amountCents,
      externalId: payment.externalId,
      failureReason: payment.failureReason,
      metadataJson: payment.metadataJson,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    };
  }
}
