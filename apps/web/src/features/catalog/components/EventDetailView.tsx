'use client';

import { TicketBatchStatus, type PricingTier } from '@eventos/graphql';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseBadge } from '@/components/atoms/BaseBadge';
import { BaseTabs, type ITabItem } from '@/components/molecules/BaseTabs';
import {
  EVENT_STATUS_LABELS,
  EVENT_STATUS_VARIANTS,
} from '@/components/organisms/EventCard/constants';
import {
  ReservationSummaryPanel,
  type IActiveReservationView,
} from '@/components/organisms/ReservationSummaryPanel';
import type { ISeatGridItem } from '@/components/organisms/SeatGrid';
import {
  VenueMapExplorer,
  type IExplorerSectorItem,
} from '@/components/organisms/VenueMapExplorer';
import { WaitingRoomPanel } from '@/components/organisms/WaitingRoomPanel';
import { useEventBySlugQuery } from '@/hooks/queries/useCatalogQueries';
import {
  useCancelReservationMutation,
  useMyActiveReservationQuery,
  useReserveTicketsMutation,
} from '@/hooks/queries/useTicketingQueries';
import {
  useJoinWaitingRoomMutation,
  useQueueStatusSubscription,
} from '@/hooks/queries/useWaitingRoomQueries';
import { extractGraphQLErrorCode, extractGraphQLErrorMessage } from '@/lib/graphql/client';
import { useReservationStore } from '@/stores/reservation';
import { useSessionStore } from '@/stores/session';
import { useWaitingRoomStore } from '@/stores/useWaitingRoomStore';
import { createBem } from '@/utils/bem';
import { formatCurrencyCents, formatDateTimePtBr } from '@/utils/format';
import styles from './EventDetailView.module.scss';

const bem = createBem(styles, 'event-detail-view');

export interface IEventDetailViewProps {
  slug: string;
}

const RESERVATION_ERROR_MESSAGES: Record<string, string> = {
  SEAT_UNAVAILABLE:
    'Um ou mais assentos selecionados acabaram de ser reservados por outro comprador.',
  HALF_PRICE_QUOTA_EXCEEDED: 'A cota de meia-entrada (40%) para este setor foi atingida.',
  CPF_LIMIT_EXCEEDED: 'Você atingiu o limite máximo de ingressos por CPF para este evento.',
  BATCH_CAPACITY_EXCEEDED: 'Não há lotes disponíveis com capacidade suficiente neste setor.',
  EVENT_SALES_NOT_OPEN: 'As vendas para este evento ainda não estão abertas.',
  RATE_LIMIT_EXCEEDED: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
  IDEMPOTENCY_CONFLICT: 'Requisição duplicada detectada. Atualize sua seleção e tente novamente.',
  QUEUE_PASS_INVALID: 'Entre na fila virtual e aguarde sua liberação antes de reservar.',
};

function resolveSectorActivePriceCents(sector: IExplorerSectorItem): number {
  const ordered = [...sector.batches].sort((a, b) => a.sortOrder - b.sortOrder);
  const active = ordered.find(
    (batch) =>
      batch.status === TicketBatchStatus.Active &&
      batch.capacity - batch.reservedCount - batch.soldCount > 0,
  );
  const fallback = ordered.find(
    (batch) => batch.capacity - batch.reservedCount - batch.soldCount > 0,
  );
  return (active ?? fallback ?? ordered[0])?.priceCents ?? 0;
}

export function EventDetailView({ slug }: IEventDetailViewProps): ReactElement {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>('map');
  const [reservationError, setReservationError] = useState<string | null>(null);

  const isAuthenticated = useSessionStore((s) => s.IS_AUTHENTICATED);
  const selectedItems = useReservationStore((s) => s.SELECTED_ITEMS);
  const idempotencyKey = useReservationStore((s) => s.IDEMPOTENCY_KEY);
  const setEvent = useReservationStore((s) => s.SET_EVENT);
  const toggleSeat = useReservationStore((s) => s.TOGGLE_SEAT);
  const addGaTicket = useReservationStore((s) => s.ADD_GA_TICKET);
  const removeItem = useReservationStore((s) => s.REMOVE_ITEM);
  const setItemPricingTier = useReservationStore((s) => s.SET_ITEM_PRICING_TIER);
  const setActiveReservation = useReservationStore((s) => s.SET_ACTIVE_RESERVATION);
  const clearReservation = useReservationStore((s) => s.CLEAR_RESERVATION);
  const clearSelection = useReservationStore((s) => s.CLEAR_SELECTION);

  const { data, isLoading, isError, refetch: refetchEvent } = useEventBySlugQuery(slug);
  const eventId = data?.event?.id ?? '';

  const { data: activeReservationData, refetch: refetchActiveReservation } =
    useMyActiveReservationQuery(eventId, isAuthenticated && Boolean(eventId));
  const reserveMutation = useReserveTicketsMutation();
  const cancelMutation = useCancelReservationMutation();

  const queuePhase = useWaitingRoomStore((s) => s.PHASE);
  const queuePosition = useWaitingRoomStore((s) => s.POSITION);
  const totalInQueue = useWaitingRoomStore((s) => s.TOTAL_IN_QUEUE);
  const etaSeconds = useWaitingRoomStore((s) => s.ETA_SECONDS);
  const queuePassToken = useWaitingRoomStore((s) => s.QUEUE_PASS_TOKEN);
  const queueAnnouncements = useWaitingRoomStore((s) => s.ANNOUNCEMENTS);
  const connectionStatus = useWaitingRoomStore((s) => s.CONNECTION_STATUS);
  const hydrateEventQueue = useWaitingRoomStore((s) => s.HYDRATE_EVENT_QUEUE);
  const joinWaitingRoomMutation = useJoinWaitingRoomMutation();
  useQueueStatusSubscription(eventId, isAuthenticated && Boolean(eventId));

  useEffect(() => {
    if (eventId) {
      hydrateEventQueue(eventId);
    }
  }, [eventId, hydrateEventQueue]);

  const handleJoinQueue = (): void => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (eventId) {
      joinWaitingRoomMutation.mutate(eventId);
    }
  };

  useEffect(() => {
    if (eventId) {
      setEvent(eventId);
    }
  }, [eventId, setEvent]);

  const activeOrder = activeReservationData?.myActiveReservation ?? null;
  useEffect(() => {
    if (activeOrder) {
      setActiveReservation(activeOrder.id, activeOrder.expiresAt);
    }
  }, [activeOrder, setActiveReservation]);

  const selectedSeatCodes = useMemo(
    () =>
      selectedItems.map((item) => item.seatCode).filter((code): code is string => code !== null),
    [selectedItems],
  );

  const rootClassName: string = bem.block();
  const heroClassName: string = bem.element('hero');
  const coverClassName: string = bem.element('cover');
  const infoClassName: string = bem.element('info');
  const titleRowClassName: string = bem.element('title-row');
  const titleClassName: string = bem.element('title');
  const metaClassName: string = bem.element('meta');
  const rulesClassName: string = bem.element('rules');
  const rulePillClassName: string = bem.element('rule-pill');
  const batchesListClassName: string = bem.element('batches-list');
  const sectorCardClassName: string = bem.element('sector-card');
  const sectorNameClassName: string = bem.element('sector-name');
  const batchRowClassName: string = bem.element('batch-row');
  const workspaceClassName: string = bem.element('workspace');

  if (isLoading) {
    return (
      <section className={rootClassName}>
        <p>Carregando detalhes do evento...</p>
      </section>
    );
  }

  if (isError || !data?.event) {
    return (
      <section className={rootClassName}>
        <BaseAlert variant="danger" message="Evento não encontrado ou indisponível no momento." />
      </section>
    );
  }

  const event = data.event;

  const explorerSectors: IExplorerSectorItem[] = event.sectors.map((sector) => ({
    id: sector.id,
    name: sector.name,
    kind: sector.kind,
    capacity: sector.capacity,
    halfPriceQuota: sector.halfPriceQuota,
    halfPriceAvailableCount: sector.availabilitySummary.halfPriceAvailableCount,
    availableCount: sector.availabilitySummary.availableCount,
    status: sector.availabilitySummary.status,
    svgShape: sector.svgShape,
    gridConfig: sector.gridConfig,
    batches: sector.batches,
    seats: sector.seats,
  }));

  const sectorNameById = new Map<string, string>(
    explorerSectors.map((sector) => [sector.id, sector.name]),
  );
  const seatCodeById = new Map<string, string>();
  for (const sector of explorerSectors) {
    for (const seat of sector.seats) {
      seatCodeById.set(seat.id, seat.code);
    }
  }

  const activeReservationView: IActiveReservationView | null = activeOrder
    ? {
        id: activeOrder.id,
        expiresAt: activeOrder.expiresAt,
        totalCents: activeOrder.totalCents,
        items: activeOrder.items.map((item) => ({
          id: item.id,
          sectorName: sectorNameById.get(item.sectorId) ?? 'Setor',
          seatCode: item.seatId ? (seatCodeById.get(item.seatId) ?? item.seatId.slice(0, 6)) : null,
          pricingTier: item.pricingTier,
          unitPriceCents: item.unitPriceCents,
        })),
      }
    : null;

  const handleToggleSeat = (sector: IExplorerSectorItem, seat: ISeatGridItem): void => {
    setReservationError(null);
    toggleSeat({
      sectorId: sector.id,
      sectorName: sector.name,
      seatId: seat.id,
      seatCode: seat.code,
      unitFullPriceCents: resolveSectorActivePriceCents(sector),
    });
  };

  const handleAddGeneralAdmission = (sector: IExplorerSectorItem): void => {
    setReservationError(null);
    addGaTicket({
      sectorId: sector.id,
      sectorName: sector.name,
      unitFullPriceCents: resolveSectorActivePriceCents(sector),
    });
  };

  const handleChangePricingTier = (clientKey: string, tier: PricingTier): void => {
    setReservationError(null);
    setItemPricingTier(clientKey, tier);
  };

  const handleReserve = (): void => {
    if (selectedItems.length === 0) {
      return;
    }
    setReservationError(null);
    reserveMutation.mutate(
      {
        input: {
          eventId: event.id,
          items: selectedItems.map((item) => ({
            sectorId: item.sectorId,
            seatId: item.seatId,
            pricingTier: item.pricingTier,
          })),
        },
        idempotencyKey,
      },
      {
        onSuccess: (result) => {
          setActiveReservation(result.reserveTickets.id, result.reserveTickets.expiresAt);
          void refetchActiveReservation();
          void refetchEvent();
        },
        onError: (error) => {
          const code = extractGraphQLErrorCode(error);
          const friendly =
            (code ? RESERVATION_ERROR_MESSAGES[code] : undefined) ??
            extractGraphQLErrorMessage(error, 'Não foi possível concluir a reserva.');
          setReservationError(friendly);
        },
      },
    );
  };

  const handleCancelReservation = (orderId: string): void => {
    setReservationError(null);
    cancelMutation.mutate(orderId, {
      onSuccess: () => {
        clearReservation();
        void refetchActiveReservation();
        void refetchEvent();
      },
      onError: (error) => {
        setReservationError(
          extractGraphQLErrorMessage(error, 'Não foi possível cancelar a reserva.'),
        );
      },
    });
  };

  const handleReservationExpire = (): void => {
    clearReservation();
    void refetchActiveReservation();
    void refetchEvent();
  };

  const handleLoginRedirect = (): void => {
    router.push('/login');
  };

  const handleProceedToCheckout = (orderId: string): void => {
    router.push(`/checkout/${orderId}`);
  };

  const sectorCards: ReactElement[] = event.sectors.map((sector) => {
    const batchRows: ReactElement[] = sector.batches.map((batch) => (
      <div key={batch.id} className={batchRowClassName}>
        <span>{batch.name}</span>
        <strong>{formatCurrencyCents(batch.priceCents)}</strong>
      </div>
    ));

    return (
      <div key={sector.id} className={sectorCardClassName}>
        <h3 className={sectorNameClassName}>{sector.name}</h3>
        <p className={metaClassName}>
          Disponíveis: {sector.availabilitySummary.availableCount} / {sector.capacity}
        </p>
        {batchRows}
      </div>
    );
  });

  const tabItems: ITabItem[] = [
    {
      value: 'map',
      label: 'Mapa & Setores',
      content: (
        <div className={workspaceClassName}>
          <VenueMapExplorer
            mapLayout={event.mapLayout}
            sectors={explorerSectors}
            selectedSeatCodes={selectedSeatCodes}
            onToggleSeat={handleToggleSeat}
            onAddGeneralAdmission={handleAddGeneralAdmission}
          />
          <ReservationSummaryPanel
            selectedItems={selectedItems}
            activeReservation={activeReservationView}
            maxTicketsPerCpf={event.maxTicketsPerCpf}
            isAuthenticated={isAuthenticated}
            isReserving={reserveMutation.isPending}
            isCancelling={cancelMutation.isPending}
            errorMessage={reservationError}
            onChangePricingTier={handleChangePricingTier}
            onRemoveItem={removeItem}
            onClearSelection={clearSelection}
            onReserve={handleReserve}
            onCancelReservation={handleCancelReservation}
            onProceedToCheckout={handleProceedToCheckout}
            onReservationExpire={handleReservationExpire}
            onLoginRedirect={handleLoginRedirect}
          />
        </div>
      ),
    },
    {
      value: 'batches',
      label: 'Lotes e Preços',
      content: <div className={batchesListClassName}>{sectorCards}</div>,
    },
  ];

  const coverNode: ReactElement = event.coverImageUrl ? (
    <img src={event.coverImageUrl} alt={event.title} className={coverClassName} />
  ) : (
    <div className={coverClassName}>Sem capa</div>
  );

  const isQueueAdmitted = queuePhase === 'ADMITTED' || Boolean(queuePassToken);

  if (!isQueueAdmitted) {
    return (
      <section className={rootClassName}>
        <WaitingRoomPanel
          eventTitle={event.title}
          venueName={event.venueName}
          salesOpenAtLabel={formatDateTimePtBr(event.salesOpenAt)}
          phase={queuePhase}
          position={queuePosition}
          totalInQueue={totalInQueue}
          etaSeconds={etaSeconds}
          announcements={queueAnnouncements}
          connectionStatus={connectionStatus}
          isAuthenticated={isAuthenticated}
          onJoinQueue={handleJoinQueue}
          isJoining={joinWaitingRoomMutation.isPending}
        />
      </section>
    );
  }

  return (
    <section className={rootClassName}>
      <div className={heroClassName}>
        {coverNode}
        <div className={infoClassName}>
          <div className={titleRowClassName}>
            <h1 className={titleClassName}>{event.title}</h1>
            <BaseBadge
              label={EVENT_STATUS_LABELS[event.status]}
              variant={EVENT_STATUS_VARIANTS[event.status]}
            />
          </div>
          <p className={metaClassName}>Local: {event.venueName}</p>
          <p className={metaClassName}>Início: {formatDateTimePtBr(event.startsAt)}</p>
          <p className={metaClassName}>
            Abertura das vendas: {formatDateTimePtBr(event.salesOpenAt)}
          </p>
          {event.description ? <p className={metaClassName}>{event.description}</p> : null}
          <div className={rulesClassName}>
            <span className={rulePillClassName}>Máx. {event.maxTicketsPerCpf} por CPF</span>
            <span className={rulePillClassName}>
              Transferência até {event.transferCutoffHours}h antes
            </span>
            <span className={rulePillClassName}>
              Reserva: {Math.round(event.reservationTtlSeconds / 60)} min
            </span>
          </div>
        </div>
      </div>

      <BaseTabs value={activeTab} items={tabItems} onValueChange={setActiveTab} />
    </section>
  );
}
