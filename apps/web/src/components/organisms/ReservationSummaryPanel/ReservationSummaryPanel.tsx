'use client';

import { PricingTier } from '@eventos/graphql';
import type { ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseBadge } from '@/components/atoms/BaseBadge';
import { BaseButton } from '@/components/atoms/BaseButton';
import { ReservationCountdown } from '@/components/molecules/ReservationCountdown';
import { createBem } from '@/utils/bem';
import { formatCurrencyCents } from '@/utils/format';
import styles from './ReservationSummaryPanel.module.scss';
import type { IReservationSummaryPanelProps } from './props';

const bem = createBem(styles, 'reservation-summary-panel');

function computeItemPriceCents(fullPriceCents: number, tier: PricingTier): number {
  return tier === PricingTier.Half ? Math.floor(fullPriceCents / 2) : fullPriceCents;
}

export function ReservationSummaryPanel({
  selectedItems,
  activeReservation,
  maxTicketsPerCpf,
  isAuthenticated,
  isReserving = false,
  isCancelling = false,
  errorMessage = null,
  onChangePricingTier,
  onRemoveItem,
  onClearSelection,
  onReserve,
  onCancelReservation,
  onProceedToCheckout,
  onReservationExpire,
  onLoginRedirect,
}: IReservationSummaryPanelProps): ReactElement {
  const rootClassName = bem.block();
  const headerClassName = bem.element('header');
  const titleClassName = bem.element('title');
  const hintClassName = bem.element('hint');
  const listClassName = bem.element('list');
  const itemClassName = bem.element('item');
  const itemTopClassName = bem.element('item-top');
  const itemTitleClassName = bem.element('item-title');
  const itemPriceClassName = bem.element('item-price');
  const itemControlsClassName = bem.element('item-controls');
  const tierGroupClassName = bem.element('tier-group');
  const totalRowClassName = bem.element('total-row');
  const actionsClassName = bem.element('actions');

  if (activeReservation) {
    const activeItemNodes = activeReservation.items.map((item) => {
      const label = item.seatCode
        ? `${item.sectorName} · Assento ${item.seatCode}`
        : `${item.sectorName} · Admissão Geral`;
      const tierLabel = item.pricingTier === PricingTier.Half ? 'Meia-entrada' : 'Inteira';

      return (
        <div key={item.id} className={itemClassName}>
          <div className={itemTopClassName}>
            <span className={itemTitleClassName}>{label}</span>
            <strong className={itemPriceClassName}>
              {formatCurrencyCents(item.unitPriceCents)}
            </strong>
          </div>
          <div className={itemControlsClassName}>
            <BaseBadge label={tierLabel} variant="neutral" />
          </div>
        </div>
      );
    });

    const handleCancelClick = (): void => {
      onCancelReservation(activeReservation.id);
    };

    const handleProceedClick = (): void => {
      onProceedToCheckout?.(activeReservation.id);
    };

    return (
      <aside className={rootClassName} aria-label="Resumo da reserva ativa">
        <div className={headerClassName}>
          <h3 className={titleClassName}>Reserva ativa</h3>
          <BaseBadge label="Reservado" variant="warning" />
        </div>

        <ReservationCountdown
          expiresAtIso={activeReservation.expiresAt}
          onExpire={onReservationExpire}
        />

        {errorMessage ? <BaseAlert variant="danger" message={errorMessage} /> : null}

        <div className={listClassName}>{activeItemNodes}</div>

        <div className={totalRowClassName}>
          <span>Total reservado</span>
          <span>{formatCurrencyCents(activeReservation.totalCents)}</span>
        </div>

        <p className={hintClassName}>
          Seus ingressos estão garantidos por até 10 minutos até a conclusão do checkout.
        </p>

        <div className={actionsClassName}>
          {onProceedToCheckout ? (
            <BaseButton label="Ir para o checkout" variant="primary" onClick={handleProceedClick} />
          ) : null}
          <BaseButton
            label="Cancelar reserva"
            variant="danger"
            isLoading={isCancelling}
            onClick={handleCancelClick}
          />
        </div>
      </aside>
    );
  }

  const totalCents = selectedItems.reduce(
    (sum, item) => sum + computeItemPriceCents(item.unitFullPriceCents, item.pricingTier),
    0,
  );

  const selectedItemNodes = selectedItems.map((item) => {
    const itemLabel = item.seatCode
      ? `${item.sectorName} · Assento ${item.seatCode}`
      : `${item.sectorName} · Admissão Geral`;
    const priceCents = computeItemPriceCents(item.unitFullPriceCents, item.pricingTier);
    const fullClassName = bem.element('tier-btn', {
      active: item.pricingTier === PricingTier.Full,
    });
    const halfClassName = bem.element('tier-btn', {
      active: item.pricingTier === PricingTier.Half,
    });

    const handleSelectFull = (): void => {
      onChangePricingTier(item.clientKey, PricingTier.Full);
    };
    const handleSelectHalf = (): void => {
      onChangePricingTier(item.clientKey, PricingTier.Half);
    };
    const handleRemove = (): void => {
      onRemoveItem(item.clientKey);
    };

    return (
      <div key={item.clientKey} className={itemClassName}>
        <div className={itemTopClassName}>
          <span className={itemTitleClassName}>{itemLabel}</span>
          <strong className={itemPriceClassName}>{formatCurrencyCents(priceCents)}</strong>
        </div>
        <div className={itemControlsClassName}>
          <div className={tierGroupClassName}>
            <button
              type="button"
              className={fullClassName}
              aria-pressed={item.pricingTier === PricingTier.Full}
              onClick={handleSelectFull}
            >
              Inteira
            </button>
            <button
              type="button"
              className={halfClassName}
              aria-pressed={item.pricingTier === PricingTier.Half}
              onClick={handleSelectHalf}
            >
              Meia-entrada
            </button>
          </div>
          <BaseButton label="Remover" variant="secondary" onClick={handleRemove} />
        </div>
      </div>
    );
  });

  const primaryActionNode: ReactElement = isAuthenticated ? (
    <BaseButton
      label="Reservar por 10 minutos"
      variant="primary"
      isDisabled={selectedItems.length === 0}
      isLoading={isReserving}
      onClick={onReserve}
    />
  ) : (
    <BaseButton label="Entrar para reservar" variant="primary" onClick={onLoginRedirect} />
  );

  return (
    <aside className={rootClassName} aria-label="Seleção de ingressos">
      <div className={headerClassName}>
        <h3 className={titleClassName}>Seus ingressos</h3>
        {selectedItems.length > 0 ? (
          <BaseButton label="Limpar" variant="secondary" onClick={onClearSelection} />
        ) : null}
      </div>

      <p className={hintClassName}>
        Limite de até {maxTicketsPerCpf} ingressos por CPF neste evento.
      </p>

      {errorMessage ? <BaseAlert variant="danger" message={errorMessage} /> : null}

      {selectedItems.length === 0 ? (
        <p className={hintClassName}>
          Selecione um setor no mapa e escolha os assentos ou ingressos de pista.
        </p>
      ) : (
        <div className={listClassName}>{selectedItemNodes}</div>
      )}

      <div className={totalRowClassName}>
        <span>Total</span>
        <span>{formatCurrencyCents(totalCents)}</span>
      </div>

      <div className={actionsClassName}>{primaryActionNode}</div>
    </aside>
  );
}
