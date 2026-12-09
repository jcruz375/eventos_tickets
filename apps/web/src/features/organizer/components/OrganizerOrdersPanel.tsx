'use client';

import { useState, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { BaseDialog } from '@/components/molecules/BaseDialog';
import { FormField } from '@/components/molecules/FormField';
import {
  OrganizerOrdersTable,
  type IOrganizerOrderRow,
} from '@/components/organisms/OrganizerOrdersTable';
import {
  useCancelAndRefundOrderMutation,
  useEventOrdersQuery,
} from '@/hooks/queries/useCheckoutQueries';
import { extractGraphQLErrorMessage } from '@/lib/graphql/client';
import { createBem } from '@/utils/bem';
import styles from './OrganizerOrdersPanel.module.scss';

const bem = createBem(styles, 'organizer-orders-panel');

export interface IOrganizerOrdersPanelProps {
  eventId: string;
}

export function OrganizerOrdersPanel({ eventId }: IOrganizerOrdersPanelProps): ReactElement {
  const ordersQuery = useEventOrdersQuery(eventId);
  const refundMutation = useCancelAndRefundOrderMutation(eventId);

  const [pendingRefundOrderId, setPendingRefundOrderId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const rootClassName = bem.block();
  const dialogBodyClassName = bem.element('dialog-body');
  const dialogActionsClassName = bem.element('dialog-actions');

  if (ordersQuery.isLoading) {
    return (
      <div className={rootClassName}>
        <p>Carregando pedidos do evento...</p>
      </div>
    );
  }

  if (ordersQuery.isError) {
    return (
      <div className={rootClassName}>
        <BaseAlert variant="danger" message="Erro ao carregar pedidos do evento." />
      </div>
    );
  }

  const rows: IOrganizerOrderRow[] = (ordersQuery.data?.eventOrders ?? []).map((order) => ({
    id: order.id,
    buyerName: order.buyerName,
    buyerCpfMasked: order.buyerCpfMasked,
    status: order.status,
    totalCents: order.totalCents,
    itemCount: order.items.length,
    paymentMethod: order.payment?.method ?? null,
    paymentStatus: order.payment?.status ?? null,
    createdAt: order.createdAt,
  }));

  const handleConfirmRefund = (): void => {
    if (!pendingRefundOrderId) {
      return;
    }
    setErrorMessage(null);
    refundMutation.mutate(
      {
        orderId: pendingRefundOrderId,
        reason: refundReason.trim() || null,
      },
      {
        onSuccess: () => {
          setPendingRefundOrderId(null);
          setRefundReason('');
        },
        onError: (err) => {
          setErrorMessage(extractGraphQLErrorMessage(err, 'Erro ao estornar pedido.'));
        },
      },
    );
  };

  return (
    <div className={rootClassName}>
      {errorMessage ? <BaseAlert variant="danger" message={errorMessage} /> : null}

      <OrganizerOrdersTable
        orders={rows}
        refundingOrderId={refundMutation.isPending ? pendingRefundOrderId : null}
        onRequestRefund={(orderId) => setPendingRefundOrderId(orderId)}
      />

      <BaseDialog
        isOpen={Boolean(pendingRefundOrderId)}
        title="Confirmar estorno do pedido"
        description="Os ingressos serão cancelados e os assentos voltarão imediatamente ao estoque público."
        onOpenChange={(open) => {
          if (!open) {
            setPendingRefundOrderId(null);
          }
        }}
      >
        <div className={dialogBodyClassName}>
          <FormField id="refund-reason-input" label="Motivo do estorno (opcional)">
            <BaseInput
              id="refund-reason-input"
              name="refundReason"
              value={refundReason}
              onChange={setRefundReason}
            />
          </FormField>
          <div className={dialogActionsClassName}>
            <BaseButton
              label="Cancelar"
              variant="secondary"
              onClick={() => setPendingRefundOrderId(null)}
            />
            <BaseButton
              label="Confirmar estorno"
              variant="danger"
              isLoading={refundMutation.isPending}
              onClick={handleConfirmRefund}
            />
          </div>
        </div>
      </BaseDialog>
    </div>
  );
}
