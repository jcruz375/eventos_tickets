import DataLoader from 'dataloader';
import type { IPaymentOutput } from '@/modules/payments/application/dtos/types.js';

export interface IPaymentsLoaderFacade {
  findLatestPaymentsByOrderIds(orderIds: readonly string[]): Promise<IPaymentOutput[]>;
}

export interface IPaymentsLoaders {
  paymentByOrderId: DataLoader<string, IPaymentOutput | null>;
}

export function createPaymentsLoaders(facade: IPaymentsLoaderFacade): IPaymentsLoaders {
  return {
    paymentByOrderId: new DataLoader<string, IPaymentOutput | null>(async (orderIds) => {
      const items = await facade.findLatestPaymentsByOrderIds(orderIds);
      const map = new Map<string, IPaymentOutput>(items.map((item) => [item.orderId, item]));
      return orderIds.map((id) => map.get(id) ?? null);
    }),
  };
}
