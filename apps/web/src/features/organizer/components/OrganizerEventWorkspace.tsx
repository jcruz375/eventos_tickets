'use client';

import {
  EventStatus,
  SectorKind,
  type CreateSectorInput,
  type CreateTicketBatchInput,
  type GridConfigInput,
} from '@eventos/graphql';
import Link from 'next/link';
import { useState, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseBadge } from '@/components/atoms/BaseBadge';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseTabs, type ITabItem } from '@/components/molecules/BaseTabs';
import {
  EVENT_STATUS_LABELS,
  EVENT_STATUS_VARIANTS,
} from '@/components/organisms/EventCard/constants';
import { VenueSectorMap, type IVenueSectorItem } from '@/components/organisms/VenueSectorMap';
import { OrganizerLiveDashboard } from '@/components/organisms/OrganizerLiveDashboard';
import {
  useCreateSectorMutation,
  useCreateTicketBatchMutation,
  useDeleteSectorMutation,
  useDeleteTicketBatchMutation,
  useEventByIdQuery,
  useGenerateSectorSeatsMutation,
  usePublishEventMutation,
  useUpdateEventMutation,
} from '@/hooks/queries/useCatalogQueries';
import {
  useOrganizerLiveMetricsSubscription,
  usePublishQueueAnnouncementMutation,
} from '@/hooks/queries/useWaitingRoomQueries';
import { extractGraphQLErrorMessage } from '@/lib/graphql/client';
import { createBem } from '@/utils/bem';
import { formatCurrencyCents } from '@/utils/format';
import { BatchFormDialog } from './BatchFormDialog';
import { EventForm, type IEventFormValues } from './EventForm';
import { OrganizerOrdersPanel } from './OrganizerOrdersPanel';
import styles from './OrganizerEventWorkspace.module.scss';
import { SeatGridBuilder } from './SeatGridBuilder';
import { SectorFormDialog } from './SectorFormDialog';

const bem = createBem(styles, 'organizer-workspace');

export interface IOrganizerEventWorkspaceProps {
  eventId: string;
}

export function OrganizerEventWorkspace({ eventId }: IOrganizerEventWorkspaceProps): ReactElement {
  const { data, isLoading, isError } = useEventByIdQuery(eventId);
  const updateEventMutation = useUpdateEventMutation(eventId);
  const publishEventMutation = usePublishEventMutation();
  const createSectorMutation = useCreateSectorMutation();
  const deleteSectorMutation = useDeleteSectorMutation();
  const generateSeatsMutation = useGenerateSectorSeatsMutation();
  const createBatchMutation = useCreateTicketBatchMutation();
  const deleteBatchMutation = useDeleteTicketBatchMutation();

  const [activeTab, setActiveTab] = useState<string>('details');
  const liveMetrics = useOrganizerLiveMetricsSubscription(eventId, activeTab === 'live');
  const publishAnnouncementMutation = usePublishQueueAnnouncementMutation();
  const [isSectorDialogOpen, setIsSectorDialogOpen] = useState<boolean>(false);
  const [batchDialogSectorId, setBatchDialogSectorId] = useState<string | null>(null);
  const [selectedSeatedSectorId, setSelectedSeatedSectorId] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const rootClassName: string = bem.block();
  const headerClassName: string = bem.element('header');
  const titleGroupClassName: string = bem.element('title-group');
  const titleClassName: string = bem.element('title');
  const actionsClassName: string = bem.element('actions');
  const sectionClassName: string = bem.element('section');
  const sectorListClassName: string = bem.element('sector-list');
  const cardClassName: string = bem.element('card');
  const cardHeaderClassName: string = bem.element('card-header');
  const metaClassName: string = bem.element('meta');
  const batchRowClassName: string = bem.element('batch-row');

  if (isLoading) {
    return (
      <section className={rootClassName}>
        <p>Carregando evento...</p>
      </section>
    );
  }

  if (isError || !data?.eventById) {
    return (
      <section className={rootClassName}>
        <BaseAlert variant="danger" message="Evento não encontrado ou acesso negado." />
      </section>
    );
  }

  const event = data.eventById;

  const handleUpdateEvent = async (values: IEventFormValues): Promise<void> => {
    setFeedbackError(null);
    try {
      await updateEventMutation.mutateAsync({
        title: values.title,
        slug: values.slug || undefined,
        description: values.description || null,
        venueName: values.venueName,
        coverImageKey: values.coverImageKey,
        salesOpenAt: values.salesOpenAt,
        startsAt: values.startsAt,
        maxTicketsPerCpf: values.maxTicketsPerCpf,
        transferCutoffHours: values.transferCutoffHours,
        reservationTtlSeconds: values.reservationTtlSeconds,
        maxConcurrentBuyers: values.maxConcurrentBuyers,
      });
    } catch (err: unknown) {
      setFeedbackError(extractGraphQLErrorMessage(err, 'Erro ao atualizar evento.'));
    }
  };

  const handlePublish = async (): Promise<void> => {
    setFeedbackError(null);
    try {
      await publishEventMutation.mutateAsync(event.id);
    } catch (err: unknown) {
      setFeedbackError(extractGraphQLErrorMessage(err, 'Erro ao publicar evento.'));
    }
  };

  const handleCreateSector = async (input: CreateSectorInput): Promise<void> => {
    await createSectorMutation.mutateAsync(input);
    setIsSectorDialogOpen(false);
  };

  const handleSaveGrid = async (sectorId: string, gridConfig: GridConfigInput): Promise<void> => {
    setFeedbackError(null);
    try {
      await generateSeatsMutation.mutateAsync({ sectorId, gridConfig });
    } catch (err: unknown) {
      setFeedbackError(extractGraphQLErrorMessage(err, 'Erro ao salvar grade de assentos.'));
    }
  };

  const handleCreateBatch = async (input: CreateTicketBatchInput): Promise<void> => {
    await createBatchMutation.mutateAsync(input);
    setBatchDialogSectorId(null);
  };

  const mapSectors: IVenueSectorItem[] = event.sectors.map((sector) => ({
    id: sector.id,
    name: sector.name,
    kind: sector.kind,
    availableCount: sector.availabilitySummary.availableCount,
    totalCapacity: sector.capacity,
    status: sector.availabilitySummary.status,
    svgShape: sector.svgShape,
  }));

  const seatedSectors = event.sectors.filter((s) => s.kind === SectorKind.Seated);
  const activeSeatedSector =
    seatedSectors.find((s) => s.id === selectedSeatedSectorId) ?? seatedSectors[0] ?? null;

  const sectorCards: ReactElement[] = event.sectors.map((sector) => (
    <div key={sector.id} className={cardClassName}>
      <div className={cardHeaderClassName}>
        <strong>{sector.name}</strong>
        <BaseBadge
          label={sector.kind === SectorKind.Seated ? 'Numerado' : 'Livre'}
          variant={sector.kind === SectorKind.Seated ? 'primary' : 'neutral'}
        />
      </div>
      <p className={metaClassName}>
        Capacidade: {sector.capacity} · Cota meia: {sector.halfPriceQuota}
      </p>
      <div className={actionsClassName}>
        {sector.kind === SectorKind.Seated ? (
          <BaseButton
            label="Editar Grade"
            variant="secondary"
            onClick={() => setSelectedSeatedSectorId(sector.id)}
          />
        ) : null}
        <BaseButton
          label="Excluir"
          variant="danger"
          onClick={() => void deleteSectorMutation.mutateAsync(sector.id)}
        />
      </div>
    </div>
  ));

  const batchSectorCards: ReactElement[] = event.sectors.map((sector) => {
    const usedCap = sector.batches.reduce((acc, b) => acc + b.capacity, 0);
    const remainingCap = Math.max(0, sector.capacity - usedCap);
    const batchRows: ReactElement[] = sector.batches.map((batch) => (
      <div key={batch.id} className={batchRowClassName}>
        <span>
          #{batch.sortOrder} {batch.name} ({batch.capacity} un.) —{' '}
          {formatCurrencyCents(batch.priceCents)}
        </span>
        <BaseButton
          label="Remover"
          variant="danger"
          onClick={() => void deleteBatchMutation.mutateAsync(batch.id)}
        />
      </div>
    ));

    return (
      <div key={sector.id} className={cardClassName}>
        <div className={cardHeaderClassName}>
          <strong>{sector.name}</strong>
          <BaseButton
            label="+ Novo Lote"
            variant="secondary"
            isDisabled={remainingCap === 0}
            onClick={() => setBatchDialogSectorId(sector.id)}
          />
        </div>
        <p className={metaClassName}>Capacidade restante para lotes: {remainingCap}</p>
        {batchRows}
      </div>
    );
  });

  const batchDialogSector = event.sectors.find((s) => s.id === batchDialogSectorId) ?? null;
  const batchDialogRemaining = batchDialogSector
    ? Math.max(
        0,
        batchDialogSector.capacity -
          batchDialogSector.batches.reduce((acc, b) => acc + b.capacity, 0),
      )
    : 0;

  const tabItems: ITabItem[] = [
    {
      value: 'details',
      label: 'Dados & Regras',
      content: (
        <EventForm
          initialValues={{
            title: event.title,
            slug: event.slug,
            description: event.description ?? '',
            venueName: event.venueName,
            coverImageKey: event.coverImageKey ?? null,
            coverImageUrl: event.coverImageUrl ?? null,
            salesOpenAt: event.salesOpenAt,
            startsAt: event.startsAt,
            maxTicketsPerCpf: event.maxTicketsPerCpf,
            transferCutoffHours: event.transferCutoffHours,
            reservationTtlSeconds: event.reservationTtlSeconds,
            maxConcurrentBuyers: event.maxConcurrentBuyers,
          }}
          submitLabel="Salvar Alterações"
          isSubmitting={updateEventMutation.isPending}
          onSubmit={handleUpdateEvent}
        />
      ),
    },
    {
      value: 'sectors',
      label: 'Setores & Mapa',
      content: (
        <div className={sectionClassName}>
          <div className={actionsClassName}>
            <BaseButton
              label="+ Adicionar Setor"
              variant="primary"
              onClick={() => setIsSectorDialogOpen(true)}
            />
          </div>
          <div className={sectorListClassName}>{sectorCards}</div>
          {event.sectors.length > 0 ? (
            <VenueSectorMap
              mapLayout={event.mapLayout}
              sectors={mapSectors}
              selectedSectorId={activeSeatedSector?.id ?? null}
              onSelectSector={(id) => setSelectedSeatedSectorId(id)}
            />
          ) : null}
          {activeSeatedSector ? (
            <SeatGridBuilder
              key={activeSeatedSector.id}
              sectorName={activeSeatedSector.name}
              initialGridConfig={activeSeatedSector.gridConfig}
              halfPriceRatio={activeSeatedSector.halfPriceRatio}
              isSaving={generateSeatsMutation.isPending}
              onSaveGrid={(grid) => handleSaveGrid(activeSeatedSector.id, grid)}
            />
          ) : null}
        </div>
      ),
    },
    {
      value: 'batches',
      label: 'Lotes',
      content: <div className={sectorListClassName}>{batchSectorCards}</div>,
    },
    {
      value: 'orders',
      label: 'Pedidos & Estornos',
      content: <OrganizerOrdersPanel eventId={event.id} />,
    },
    {
      value: 'live',
      label: 'Ao Vivo',
      content: (
        <OrganizerLiveDashboard
          eventTitle={event.title}
          metrics={liveMetrics}
          isPublishing={publishAnnouncementMutation.isPending}
          onPublishAnnouncement={async (message) => {
            await publishAnnouncementMutation.mutateAsync({ eventId: event.id, message });
          }}
        />
      ),
    },
  ];

  return (
    <section className={rootClassName}>
      <div className={headerClassName}>
        <div className={titleGroupClassName}>
          <h1 className={titleClassName}>{event.title}</h1>
          <BaseBadge
            label={EVENT_STATUS_LABELS[event.status]}
            variant={EVENT_STATUS_VARIANTS[event.status]}
          />
        </div>
        <div className={actionsClassName}>
          <Link href={`/events/${event.slug}`}>Ver página pública</Link>
          {event.status === EventStatus.Draft ? (
            <BaseButton
              label="Publicar Evento"
              variant="primary"
              isLoading={publishEventMutation.isPending}
              onClick={() => void handlePublish()}
            />
          ) : null}
        </div>
      </div>

      {feedbackError ? <BaseAlert variant="danger" message={feedbackError} /> : null}

      <BaseTabs value={activeTab} items={tabItems} onValueChange={setActiveTab} />

      <SectorFormDialog
        isOpen={isSectorDialogOpen}
        eventId={event.id}
        isSubmitting={createSectorMutation.isPending}
        errorMessage={
          createSectorMutation.error
            ? extractGraphQLErrorMessage(createSectorMutation.error, 'Erro ao criar setor.')
            : null
        }
        onOpenChange={setIsSectorDialogOpen}
        onSubmit={handleCreateSector}
      />

      {batchDialogSector ? (
        <BatchFormDialog
          isOpen
          sectorId={batchDialogSector.id}
          sectorName={batchDialogSector.name}
          remainingCapacity={batchDialogRemaining}
          nextSortOrder={batchDialogSector.batches.length + 1}
          isSubmitting={createBatchMutation.isPending}
          errorMessage={
            createBatchMutation.error
              ? extractGraphQLErrorMessage(createBatchMutation.error, 'Erro ao criar lote.')
              : null
          }
          onOpenChange={(open) => {
            if (!open) {
              setBatchDialogSectorId(null);
            }
          }}
          onSubmit={handleCreateBatch}
        />
      ) : null}
    </section>
  );
}
