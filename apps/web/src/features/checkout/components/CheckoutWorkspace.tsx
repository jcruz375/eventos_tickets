'use client';

import { useRouter } from 'next/navigation';
import { useState, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { CheckoutPanel, type ICheckoutSubmitPayload } from '@/components/organisms/CheckoutPanel';
import {
  useOrderByIdQuery,
  useOrderPaymentQuery,
  useStartCheckoutMutation,
} from '@/hooks/queries/useCheckoutQueries';
import { extractGraphQLErrorMessage } from '@/lib/graphql/client';
import { useReservationStore } from '@/stores/reservation';
import { createBem } from '@/utils/bem';
import styles from './CheckoutWorkspace.module.scss';

const bem = createBem(styles, 'checkout-workspace');

export interface ICheckoutWorkspaceProps {
  orderId: string;
}

export function CheckoutWorkspace({ orderId }: ICheckoutWorkspaceProps): ReactElement {
  const router = useRouter();
  const clearReservation = useReservationStore((s) => s.CLEAR_RESERVATION);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `chk-${crypto.randomUUID()}`
      : `chk-${Date.now()}`,
  );

  const orderQuery = useOrderByIdQuery(orderId);
  const paymentQuery = useOrderPaymentQuery(orderId, Boolean(orderQuery.data?.order));
  const startCheckoutMutation = useStartCheckoutMutation();

  const rootClassName = bem.block();

  if (orderQuery.isLoading) {
    return (
      <section className={rootClassName}>
        <p>Carregando pedido...</p>
      </section>
    );
  }

  const order = orderQuery.data?.order ?? null;
  if (orderQuery.isError || !order) {
    return (
      <section className={rootClassName}>
        <BaseAlert variant="danger" message="Pedido não encontrado ou inacessível." />
        <BaseButton
          label="Voltar para eventos"
          variant="secondary"
          onClick={() => router.push('/')}
        />
      </section>
    );
  }

  const handleSubmitPayment = (payload: ICheckoutSubmitPayload): void => {
    setCheckoutError(null);
    startCheckoutMutation.mutate(
      {
        input: {
          orderId: order.id,
          method: payload.method,
          cardHolderName: payload.cardHolderName,
          cardLast4: payload.cardLast4,
          cardBrand: payload.cardBrand,
        },
        idempotencyKey,
      },
      {
        onSuccess: () => {
          setIdempotencyKey(
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? `chk-${crypto.randomUUID()}`
              : `chk-${Date.now()}`,
          );
          void paymentQuery.refetch();
        },
        onError: (err) => {
          setCheckoutError(
            extractGraphQLErrorMessage(err, 'Não foi possível iniciar o pagamento.'),
          );
        },
      },
    );
  };

  const handleReservationExpire = (): void => {
    clearReservation();
    void orderQuery.refetch();
  };

  const handleGoToWallet = (): void => {
    clearReservation();
    router.push('/wallet');
  };

  const rawPayment = paymentQuery.data?.orderPayment ?? null;
  const paymentView = rawPayment
    ? {
        id: rawPayment.id,
        method: rawPayment.method,
        status: rawPayment.status,
        amountCents: rawPayment.amountCents,
        pixCopyPaste: rawPayment.pixCopyPaste ?? null,
        pixQrPayload: rawPayment.pixQrPayload ?? null,
        cardLast4: rawPayment.cardLast4 ?? null,
        cardBrand: rawPayment.cardBrand ?? null,
        failureReason: rawPayment.failureReason ?? null,
      }
    : null;

  return (
    <section className={rootClassName}>
      <CheckoutPanel
        order={{
          id: order.id,
          totalCents: order.totalCents,
          expiresAt: order.expiresAt,
          itemCount: order.items.length,
        }}
        payment={paymentView}
        isSubmitting={startCheckoutMutation.isPending}
        errorMessage={checkoutError}
        onSubmitPayment={handleSubmitPayment}
        onReservationExpire={handleReservationExpire}
        onGoToWallet={handleGoToWallet}
      />
    </section>
  );
}
