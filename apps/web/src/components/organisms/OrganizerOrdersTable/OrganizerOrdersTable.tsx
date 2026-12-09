'use client';

import { OrderStatus } from '@eventos/graphql';
import type { ReactElement } from 'react';
import { BaseBadge, type TBaseBadgeVariant } from '@/components/atoms/BaseBadge';
import { BaseButton } from '@/components/atoms/BaseButton';
import { createBem } from '@/utils/bem';
import { formatCurrencyCents, formatDateTimePtBr } from '@/utils/format';
import styles from './OrganizerOrdersTable.module.scss';
import type { IOrganizerOrdersTableProps } from './props';

const bem = createBem(styles, 'organizer-orders-table');

const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  [OrderStatus.Reserved]: 'Reservado',
  [OrderStatus.Paid]: 'Pago',
  [OrderStatus.Expired]: 'Expirado',
  [OrderStatus.Cancelled]: 'Cancelado',
  [OrderStatus.Refunded]: 'Estornado',
};

const ORDER_STATUS_VARIANT: Record<OrderStatus, TBaseBadgeVariant> = {
  [OrderStatus.Reserved]: 'warning',
  [OrderStatus.Paid]: 'success',
  [OrderStatus.Expired]: 'neutral',
  [OrderStatus.Cancelled]: 'neutral',
  [OrderStatus.Refunded]: 'danger',
};

export function OrganizerOrdersTable({
  orders,
  refundingOrderId = null,
  onRequestRefund,
}: IOrganizerOrdersTableProps): ReactElement {
  const rootClassName = bem.block();
  const emptyClassName = bem.element('empty');
  const tableClassName = bem.element('table');
  const thClassName = bem.element('th');
  const tdClassName = bem.element('td');
  const subClassName = bem.element('sub');

  if (orders.length === 0) {
    return (
      <div className={rootClassName}>
        <p className={emptyClassName}>Nenhum pedido registrado para este evento até o momento.</p>
      </div>
    );
  }

  const rows = orders.map((order) => {
    const canRefund = order.status === OrderStatus.Paid;
    const paymentLabel = order.paymentMethod
      ? `${order.paymentMethod} (${order.paymentStatus ?? '—'})`
      : '—';

    const handleRefundClick = (): void => {
      onRequestRefund(order.id);
    };

    return (
      <tr key={order.id}>
        <td className={tdClassName}>
          <strong>{order.buyerName}</strong>
          <span className={subClassName}>{order.buyerCpfMasked}</span>
        </td>
        <td className={tdClassName}>
          <BaseBadge
            label={ORDER_STATUS_LABEL[order.status]}
            variant={ORDER_STATUS_VARIANT[order.status]}
          />
        </td>
        <td className={tdClassName}>{paymentLabel}</td>
        <td className={tdClassName}>
          <strong>{formatCurrencyCents(order.totalCents)}</strong>
          <span className={subClassName}>{order.itemCount} ingresso(s)</span>
        </td>
        <td className={tdClassName}>{formatDateTimePtBr(order.createdAt)}</td>
        <td className={tdClassName}>
          {canRefund ? (
            <BaseButton
              label="Estornar pedido"
              variant="danger"
              isLoading={refundingOrderId === order.id}
              onClick={handleRefundClick}
            />
          ) : (
            <span className={subClassName}>—</span>
          )}
        </td>
      </tr>
    );
  });

  return (
    <div className={rootClassName}>
      <table className={tableClassName}>
        <thead>
          <tr>
            <th className={thClassName}>Comprador</th>
            <th className={thClassName}>Status</th>
            <th className={thClassName}>Pagamento</th>
            <th className={thClassName}>Total</th>
            <th className={thClassName}>Data</th>
            <th className={thClassName}>Ações</th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}
