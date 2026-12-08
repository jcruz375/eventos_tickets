'use client';

import type { CreateTicketBatchInput } from '@eventos/graphql';
import { useState, type FormEvent, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { BaseDialog } from '@/components/molecules/BaseDialog';
import { FormField } from '@/components/molecules/FormField';
import { fromDatetimeLocalValue } from '@/utils/format';

export interface IBatchFormDialogProps {
  isOpen: boolean;
  sectorId: string;
  sectorName: string;
  remainingCapacity: number;
  nextSortOrder: number;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (input: CreateTicketBatchInput) => Promise<void>;
}

export function BatchFormDialog({
  isOpen,
  sectorId,
  sectorName,
  remainingCapacity,
  nextSortOrder,
  isSubmitting = false,
  errorMessage = null,
  onOpenChange,
  onSubmit,
}: IBatchFormDialogProps): ReactElement {
  const [name, setName] = useState<string>(`${nextSortOrder}º Lote`);
  const [sortOrder, setSortOrder] = useState<string>(String(nextSortOrder));
  const [priceBrl, setPriceBrl] = useState<string>('120.00');
  const [capacity, setCapacity] = useState<string>(String(Math.max(1, remainingCapacity)));
  const [startsAt, setStartsAt] = useState<string>('');
  const [endsAt, setEndsAt] = useState<string>('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const priceFloat = Number.parseFloat(priceBrl.replace(',', '.')) || 0;
    const priceCents = Math.max(0, Math.round(priceFloat * 100));

    await onSubmit({
      sectorId,
      name,
      sortOrder: Number.parseInt(sortOrder, 10) || 1,
      priceCents,
      capacity: Number.parseInt(capacity, 10) || 1,
      startsAt: startsAt ? fromDatetimeLocalValue(startsAt) : null,
      endsAt: endsAt ? fromDatetimeLocalValue(endsAt) : null,
    });
  };

  return (
    <BaseDialog
      isOpen={isOpen}
      title={`Novo Lote — ${sectorName}`}
      description={`Capacidade disponível no setor: ${remainingCapacity} ingressos.`}
      onOpenChange={onOpenChange}
    >
      <form onSubmit={(e) => void handleSubmit(e)}>
        {errorMessage ? <BaseAlert variant="danger" message={errorMessage} /> : null}
        <FormField id="batch-name" label="Nome do Lote" isRequired>
          <BaseInput id="batch-name" name="name" value={name} onChange={setName} />
        </FormField>
        <FormField id="batch-order" label="Ordem (sortOrder)" isRequired>
          <BaseInput
            id="batch-order"
            name="sortOrder"
            type="number"
            value={sortOrder}
            onChange={setSortOrder}
          />
        </FormField>
        <FormField id="batch-price" label="Preço (R$)" isRequired>
          <BaseInput
            id="batch-price"
            name="priceBrl"
            type="number"
            value={priceBrl}
            onChange={setPriceBrl}
          />
        </FormField>
        <FormField id="batch-cap" label="Capacidade do Lote" isRequired>
          <BaseInput
            id="batch-cap"
            name="capacity"
            type="number"
            value={capacity}
            onChange={setCapacity}
          />
        </FormField>
        <FormField id="batch-start" label="Início (opcional)">
          <BaseInput
            id="batch-start"
            name="startsAt"
            type="datetime-local"
            value={startsAt}
            onChange={setStartsAt}
          />
        </FormField>
        <FormField id="batch-end" label="Término (opcional)">
          <BaseInput
            id="batch-end"
            name="endsAt"
            type="datetime-local"
            value={endsAt}
            onChange={setEndsAt}
          />
        </FormField>
        <BaseButton type="submit" label="Criar Lote" variant="primary" isLoading={isSubmitting} />
      </form>
    </BaseDialog>
  );
}
