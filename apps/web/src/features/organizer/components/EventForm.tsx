'use client';

import { useState, type ChangeEvent, type FormEvent, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { FormField } from '@/components/molecules/FormField';
import { uploadCoverImage } from '@/lib/uploads/uploadCoverImage';
import { createBem } from '@/utils/bem';
import { fromDatetimeLocalValue, toDatetimeLocalValue } from '@/utils/format';
import styles from './EventForm.module.scss';

const bem = createBem(styles, 'event-form');

export interface IEventFormValues {
  title: string;
  slug: string;
  description: string;
  venueName: string;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  salesOpenAt: string;
  startsAt: string;
  maxTicketsPerCpf: number;
  transferCutoffHours: number;
  reservationTtlSeconds: number;
  maxConcurrentBuyers: number;
}

export interface IEventFormProps {
  initialValues?: Partial<IEventFormValues>;
  submitLabel: string;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onSubmit: (values: IEventFormValues) => Promise<void>;
}

export function EventForm({
  initialValues,
  submitLabel,
  isSubmitting = false,
  errorMessage = null,
  onSubmit,
}: IEventFormProps): ReactElement {
  const [title, setTitle] = useState<string>(initialValues?.title ?? '');
  const [slug, setSlug] = useState<string>(initialValues?.slug ?? '');
  const [venueName, setVenueName] = useState<string>(initialValues?.venueName ?? '');
  const [description, setDescription] = useState<string>(initialValues?.description ?? '');
  const [coverImageKey, setCoverImageKey] = useState<string | null>(
    initialValues?.coverImageKey ?? null,
  );
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(
    initialValues?.coverImageUrl ?? null,
  );
  const [salesOpenAt, setSalesOpenAt] = useState<string>(
    initialValues?.salesOpenAt
      ? toDatetimeLocalValue(initialValues.salesOpenAt)
      : '2026-06-01T12:00',
  );
  const [startsAt, setStartsAt] = useState<string>(
    initialValues?.startsAt ? toDatetimeLocalValue(initialValues.startsAt) : '2026-07-01T20:00',
  );
  const [maxTicketsPerCpf, setMaxTicketsPerCpf] = useState<string>(
    String(initialValues?.maxTicketsPerCpf ?? 4),
  );
  const [transferCutoffHours, setTransferCutoffHours] = useState<string>(
    String(initialValues?.transferCutoffHours ?? 2),
  );
  const [reservationTtlSeconds, setReservationTtlSeconds] = useState<string>(
    String(initialValues?.reservationTtlSeconds ?? 600),
  );
  const [maxConcurrentBuyers, setMaxConcurrentBuyers] = useState<string>(
    String(initialValues?.maxConcurrentBuyers ?? 500),
  );
  const [isUploadingCover, setIsUploadingCover] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const rootClassName: string = bem.block();
  const gridClassName: string = bem.element('grid');
  const fieldClassName: string = bem.element('field');
  const labelClassName: string = bem.element('label');
  const textareaClassName: string = bem.element('textarea');
  const coverPreviewClassName: string = bem.element('cover-preview');
  const actionsClassName: string = bem.element('actions');

  const handleCoverFileChange = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setUploadError(null);
    setIsUploadingCover(true);
    try {
      const uploaded = await uploadCoverImage(file);
      setCoverImageKey(uploaded.key);
      setCoverImageUrl(uploaded.publicUrl);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Falha ao enviar capa.');
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    await onSubmit({
      title,
      slug,
      description,
      venueName,
      coverImageKey,
      coverImageUrl,
      salesOpenAt: fromDatetimeLocalValue(salesOpenAt),
      startsAt: fromDatetimeLocalValue(startsAt),
      maxTicketsPerCpf: Number.parseInt(maxTicketsPerCpf, 10) || 4,
      transferCutoffHours: Number.parseInt(transferCutoffHours, 10) || 2,
      reservationTtlSeconds: Number.parseInt(reservationTtlSeconds, 10) || 600,
      maxConcurrentBuyers: Number.parseInt(maxConcurrentBuyers, 10) || 500,
    });
  };

  return (
    <form className={rootClassName} onSubmit={(e) => void handleSubmit(e)}>
      {errorMessage ? <BaseAlert variant="danger" message={errorMessage} /> : null}
      {uploadError ? <BaseAlert variant="danger" message={uploadError} /> : null}

      <div className={gridClassName}>
        <FormField id="evt-title" label="Título do Evento" isRequired>
          <BaseInput id="evt-title" name="title" value={title} onChange={setTitle} />
        </FormField>
        <FormField id="evt-slug" label="Slug (URL)">
          <BaseInput
            id="evt-slug"
            name="slug"
            placeholder="gerado-automaticamente"
            value={slug}
            onChange={setSlug}
          />
        </FormField>
        <FormField id="evt-venue" label="Local / Arena" isRequired>
          <BaseInput id="evt-venue" name="venueName" value={venueName} onChange={setVenueName} />
        </FormField>
      </div>

      <div className={fieldClassName}>
        <label htmlFor="evt-description" className={labelClassName}>
          Descrição
        </label>
        <textarea
          id="evt-description"
          className={textareaClassName}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className={fieldClassName}>
        <label htmlFor="evt-cover" className={labelClassName}>
          Capa do Evento (MinIO S3 — JPEG, PNG ou WebP até 5 MB)
        </label>
        <input
          id="evt-cover"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={isUploadingCover}
          onChange={(e) => void handleCoverFileChange(e)}
        />
        {coverImageUrl ? (
          <img src={coverImageUrl} alt="Prévia da capa" className={coverPreviewClassName} />
        ) : null}
      </div>

      <div className={gridClassName}>
        <FormField id="evt-sales-open" label="Abertura das Vendas" isRequired>
          <BaseInput
            id="evt-sales-open"
            name="salesOpenAt"
            type="datetime-local"
            value={salesOpenAt}
            onChange={setSalesOpenAt}
          />
        </FormField>
        <FormField id="evt-starts-at" label="Início do Evento" isRequired>
          <BaseInput
            id="evt-starts-at"
            name="startsAt"
            type="datetime-local"
            value={startsAt}
            onChange={setStartsAt}
          />
        </FormField>
        <FormField id="evt-max-cpf" label="Máximo por CPF" isRequired>
          <BaseInput
            id="evt-max-cpf"
            name="maxTicketsPerCpf"
            type="number"
            value={maxTicketsPerCpf}
            onChange={setMaxTicketsPerCpf}
          />
        </FormField>
        <FormField id="evt-cutoff" label="Corte Transferência (h)" isRequired>
          <BaseInput
            id="evt-cutoff"
            name="transferCutoffHours"
            type="number"
            value={transferCutoffHours}
            onChange={setTransferCutoffHours}
          />
        </FormField>
        <FormField id="evt-ttl" label="TTL Reserva (s)" isRequired>
          <BaseInput
            id="evt-ttl"
            name="reservationTtlSeconds"
            type="number"
            value={reservationTtlSeconds}
            onChange={setReservationTtlSeconds}
          />
        </FormField>
        <FormField id="evt-concurrent" label="Compradores Simultâneos" isRequired>
          <BaseInput
            id="evt-concurrent"
            name="maxConcurrentBuyers"
            type="number"
            value={maxConcurrentBuyers}
            onChange={setMaxConcurrentBuyers}
          />
        </FormField>
      </div>

      <div className={actionsClassName}>
        <BaseButton
          type="submit"
          label={submitLabel}
          variant="primary"
          isLoading={isSubmitting || isUploadingCover}
        />
      </div>
    </form>
  );
}
