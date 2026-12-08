import type {
  TFraudStatus,
  TOrderItemStatus,
  TOrderStatus,
  TPricingTier,
} from '@/modules/ticketing/domain/constants.js';
import { Order } from '@/modules/ticketing/domain/entities/Order.js';
import { OrderItem } from '@/modules/ticketing/domain/entities/OrderItem.js';
import type { TNewOrderItemRow, TNewOrderRow, TOrderItemRow, TOrderRow } from './schema.js';

export class OrderMapper {
  public static toDomain(orderRow: TOrderRow, itemRows: readonly TOrderItemRow[]): Order {
    const items = itemRows.map((row) =>
      OrderItem.reconstitute(
        {
          orderId: row.orderId,
          sectorId: row.sectorId,
          batchId: row.batchId,
          seatId: row.seatId,
          pricingTier: row.pricingTier as TPricingTier,
          unitPriceCents: row.unitPriceCents,
          status: row.status as TOrderItemStatus,
        },
        row.id,
      ),
    );

    return Order.reconstitute(
      {
        eventId: orderRow.eventId,
        buyerId: orderRow.buyerId,
        buyerCpfHash: orderRow.buyerCpfHash,
        status: orderRow.status as TOrderStatus,
        fraudStatus: orderRow.fraudStatus as TFraudStatus,
        totalCents: orderRow.totalCents,
        idempotencyKey: orderRow.idempotencyKey,
        expiresAt: orderRow.expiresAt,
        paidAt: orderRow.paidAt,
        cancelledAt: orderRow.cancelledAt,
        createdAt: orderRow.createdAt,
        items,
      },
      orderRow.id,
    );
  }

  public static toPersistence(order: Order): {
    orderRow: TNewOrderRow;
    itemRows: TNewOrderItemRow[];
  } {
    return {
      orderRow: {
        id: order.id,
        eventId: order.eventId,
        buyerId: order.buyerId,
        buyerCpfHash: order.buyerCpfHash,
        status: order.status,
        fraudStatus: order.fraudStatus,
        totalCents: order.totalCents,
        idempotencyKey: order.idempotencyKey,
        expiresAt: order.expiresAt,
        paidAt: order.paidAt,
        cancelledAt: order.cancelledAt,
        createdAt: order.createdAt,
      },
      itemRows: order.items.map((item) => ({
        id: item.id,
        orderId: item.orderId,
        sectorId: item.sectorId,
        batchId: item.batchId,
        seatId: item.seatId,
        pricingTier: item.pricingTier,
        unitPriceCents: item.unitPriceCents,
        status: item.status,
      })),
    };
  }
}
