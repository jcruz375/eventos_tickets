'use client';

import { SectorKind, SvgShapeKind, type CreateSectorInput } from '@eventos/graphql';
import { useState, type FormEvent, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { BaseDialog } from '@/components/molecules/BaseDialog';
import { BaseSelect } from '@/components/molecules/BaseSelect';
import { FormField } from '@/components/molecules/FormField';

export interface ISectorFormDialogProps {
  isOpen: boolean;
  eventId: string;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (input: CreateSectorInput) => Promise<void>;
}

const PRESETS: Record<string, { x: number; y: number; width: number; height: number }> = {
  pista: { x: 140, y: 120, width: 520, height: 140 },
  camarote: { x: 60, y: 290, width: 220, height: 150 },
  cadeira: { x: 320, y: 290, width: 420, height: 150 },
};

export function SectorFormDialog({
  isOpen,
  eventId,
  isSubmitting = false,
  errorMessage = null,
  onOpenChange,
  onSubmit,
}: ISectorFormDialogProps): ReactElement {
  const [name, setName] = useState<string>('');
  const [kind, setKind] = useState<SectorKind>(SectorKind.GeneralAdmission);
  const [capacity, setCapacity] = useState<string>('100');
  const [halfPriceRatio, setHalfPriceRatio] = useState<string>('0.4');
  const [preset, setPreset] = useState<string>('pista');

  const parsedCapacity = Number.parseInt(capacity, 10) || 0;
  const parsedRatio = Number.parseFloat(halfPriceRatio) || 0.4;
  const halfQuotaPreview = Math.floor(parsedCapacity * parsedRatio);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const shape = PRESETS[preset] ?? { x: 140, y: 120, width: 520, height: 140 };
    await onSubmit({
      eventId,
      name,
      kind,
      capacity: Math.max(1, parsedCapacity),
      halfPriceRatio: parsedRatio,
      svgShape: {
        kind: SvgShapeKind.Rect,
        x: shape.x,
        y: shape.y,
        width: shape.width,
        height: shape.height,
      },
    });
  };

  return (
    <BaseDialog
      isOpen={isOpen}
      title="Novo Setor"
      description="Configure capacidade, meia-entrada (40%) e posição no mapa SVG."
      onOpenChange={onOpenChange}
    >
      <form onSubmit={(e) => void handleSubmit(e)}>
        {errorMessage ? <BaseAlert variant="danger" message={errorMessage} /> : null}
        <FormField id="sec-name" label="Nome do Setor" isRequired>
          <BaseInput id="sec-name" name="name" value={name} onChange={setName} />
        </FormField>
        <FormField id="sec-kind" label="Tipo de Setor" isRequired>
          <BaseSelect
            value={kind}
            ariaLabel="Tipo de Setor"
            options={[
              { value: SectorKind.GeneralAdmission, label: 'Admissão Geral (Pista / Camarote)' },
              { value: SectorKind.Seated, label: 'Cadeira Numerada (Grade de Assentos)' },
            ]}
            onValueChange={(val) => setKind(val as SectorKind)}
          />
        </FormField>
        <FormField id="sec-cap" label="Capacidade Inicial" isRequired>
          <BaseInput
            id="sec-cap"
            name="capacity"
            type="number"
            value={capacity}
            onChange={setCapacity}
          />
        </FormField>
        <FormField
          id="sec-ratio"
          label={`Proporção Meia-Entrada (Cota calculada: ${halfQuotaPreview})`}
        >
          <BaseInput
            id="sec-ratio"
            name="halfPriceRatio"
            type="number"
            value={halfPriceRatio}
            onChange={setHalfPriceRatio}
          />
        </FormField>
        <FormField id="sec-preset" label="Posição no Mapa SVG">
          <BaseSelect
            value={preset}
            ariaLabel="Posição no Mapa SVG"
            options={[
              { value: 'pista', label: 'Centro / Pista' },
              { value: 'camarote', label: 'Lateral Esquerda / Camarote' },
              { value: 'cadeira', label: 'Inferior Direita / Plateia' },
            ]}
            onValueChange={setPreset}
          />
        </FormField>
        <BaseButton type="submit" label="Criar Setor" variant="primary" isLoading={isSubmitting} />
      </form>
    </BaseDialog>
  );
}
