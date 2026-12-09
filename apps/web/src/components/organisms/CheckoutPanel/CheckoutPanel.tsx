'use client';

import { PaymentMethod, PaymentStatus } from '@eventos/graphql';
import { useState, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseBadge } from '@/components/atoms/BaseBadge';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { FormField } from '@/components/molecules/FormField';
import { ReservationCountdown } from '@/components/molecules/ReservationCountdown';
import { createBem } from '@/utils/bem';
import { formatCurrencyCents } from '@/utils/format';
import styles from './CheckoutPanel.module.scss';
import type { ICheckoutPanelProps } from './props';

const bem = createBem(styles, 'checkout-panel');

export function CheckoutPanel({
  order,
  payment,
  isSubmitting = false,
  errorMessage = null,
  onSubmitPayment,
  onReservationExpire,
  onGoToWallet,
}: ICheckoutPanelProps): ReactElement {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(PaymentMethod.Pix);
  const [cardHolderName, setCardHolderName] = useState<string>('');
  const [cardLast4, setCardLast4] = useState<string>('4242');
  const [cardBrand, setCardBrand] = useState<string>('VISA');
  const [hasCopiedPix, setHasCopiedPix] = useState<boolean>(false);

  const rootClassName = bem.block();
  const headerClassName = bem.element('header');
  const titleClassName = bem.element('title');
  const summaryClassName = bem.element('summary');
  const methodsClassName = bem.element('methods');
  const cardFieldsClassName = bem.element('card-fields');
  const pixBoxClassName = bem.element('pix-box');
  const pixCodeClassName = bem.element('pix-code');
  const actionsClassName = bem.element('actions');

  const isApproved = payment?.status === PaymentStatus.Approved;
  const isPending = payment?.status === PaymentStatus.Pending;
  const isFailed = payment?.status === PaymentStatus.Failed;

  const pixBtnClassName = bem.element('method-btn', {
    active: selectedMethod === PaymentMethod.Pix,
  });
  const cardBtnClassName = bem.element('method-btn', {
    active: selectedMethod === PaymentMethod.Card,
  });

  const handleSelectPix = (): void => {
    setSelectedMethod(PaymentMethod.Pix);
  };

  const handleSelectCard = (): void => {
    setSelectedMethod(PaymentMethod.Card);
  };

  const handleCopyPix = (): void => {
    if (!payment?.pixCopyPaste || typeof navigator === 'undefined') {
      return;
    }
    void navigator.clipboard?.writeText(payment.pixCopyPaste);
    setHasCopiedPix(true);
  };

  const handleSubmit = (): void => {
    if (selectedMethod === PaymentMethod.Card) {
      onSubmitPayment({
        method: PaymentMethod.Card,
        cardHolderName: cardHolderName.trim() || 'Titular Demo',
        cardLast4: cardLast4.trim() || '4242',
        cardBrand: cardBrand.trim() || 'VISA',
      });
      return;
    }
    onSubmitPayment({ method: PaymentMethod.Pix });
  };

  const submitLabel = isFailed ? 'Tentar novamente' : 'Confirmar pagamento';
  const copyLabel = hasCopiedPix ? 'Código Pix copiado' : 'Copiar código Pix';

  return (
    <section className={rootClassName} aria-label="Checkout do pedido">
      <div className={headerClassName}>
        <h2 className={titleClassName}>Finalizar compra</h2>
        <BaseBadge
          label={isApproved ? 'Aprovado' : isPending ? 'Aguardando pagamento' : 'Em aberto'}
          variant={isApproved ? 'success' : isPending ? 'warning' : 'neutral'}
        />
      </div>

      {!isApproved ? (
        <ReservationCountdown expiresAtIso={order.expiresAt} onExpire={onReservationExpire} />
      ) : null}

      <div className={summaryClassName}>
        <span>{order.itemCount} ingresso(s)</span>
        <strong>{formatCurrencyCents(order.totalCents)}</strong>
      </div>

      {errorMessage ? <BaseAlert variant="danger" message={errorMessage} /> : null}
      {isFailed && payment?.failureReason ? (
        <BaseAlert variant="danger" message={payment.failureReason} />
      ) : null}

      {isApproved ? (
        <>
          <BaseAlert
            variant="success"
            message="Pagamento aprovado! Seus ingressos já foram emitidos."
          />
          <div className={actionsClassName}>
            <BaseButton label="Ir para Meus Ingressos" variant="primary" onClick={onGoToWallet} />
          </div>
        </>
      ) : null}

      {isPending && payment?.pixCopyPaste ? (
        <div className={pixBoxClassName}>
          <strong>Pague com Pix copia e cola</strong>
          <p className={pixCodeClassName}>{payment.pixCopyPaste}</p>
          <div className={actionsClassName}>
            <BaseButton label={copyLabel} variant="secondary" onClick={handleCopyPix} />
          </div>
        </div>
      ) : null}

      {!isApproved && !isPending ? (
        <>
          <div className={methodsClassName}>
            <button
              type="button"
              className={pixBtnClassName}
              aria-pressed={selectedMethod === PaymentMethod.Pix}
              onClick={handleSelectPix}
            >
              Pix
            </button>
            <button
              type="button"
              className={cardBtnClassName}
              aria-pressed={selectedMethod === PaymentMethod.Card}
              onClick={handleSelectCard}
            >
              Cartão de crédito (simulado)
            </button>
          </div>

          {selectedMethod === PaymentMethod.Card ? (
            <div className={cardFieldsClassName}>
              <FormField id="checkout-card-holder" label="Nome no cartão">
                <BaseInput
                  id="checkout-card-holder"
                  name="cardHolderName"
                  value={cardHolderName}
                  onChange={setCardHolderName}
                />
              </FormField>
              <FormField
                id="checkout-card-last4"
                label="Últimos 4 dígitos (use 0000 para simular recusa)"
              >
                <BaseInput
                  id="checkout-card-last4"
                  name="cardLast4"
                  value={cardLast4}
                  onChange={setCardLast4}
                />
              </FormField>
              <FormField id="checkout-card-brand" label="Bandeira">
                <BaseInput
                  id="checkout-card-brand"
                  name="cardBrand"
                  value={cardBrand}
                  onChange={setCardBrand}
                />
              </FormField>
            </div>
          ) : null}

          <div className={actionsClassName}>
            <BaseButton
              label={submitLabel}
              variant="primary"
              isLoading={isSubmitting}
              onClick={handleSubmit}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}
