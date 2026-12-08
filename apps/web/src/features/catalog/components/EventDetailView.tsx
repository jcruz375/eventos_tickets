'use client';

import { useState, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseBadge } from '@/components/atoms/BaseBadge';
import { BaseTabs, type ITabItem } from '@/components/molecules/BaseTabs';
import {
  EVENT_STATUS_LABELS,
  EVENT_STATUS_VARIANTS,
} from '@/components/organisms/EventCard/constants';
import {
  VenueMapExplorer,
  type IExplorerSectorItem,
} from '@/components/organisms/VenueMapExplorer';
import { useEventBySlugQuery } from '@/hooks/queries/useCatalogQueries';
import { createBem } from '@/utils/bem';
import { formatCurrencyCents, formatDateTimePtBr } from '@/utils/format';
import styles from './EventDetailView.module.scss';

const bem = createBem(styles, 'event-detail-view');

export interface IEventDetailViewProps {
  slug: string;
}

export function EventDetailView({ slug }: IEventDetailViewProps): ReactElement {
  const [activeTab, setActiveTab] = useState<string>('map');
  const { data, isLoading, isError } = useEventBySlugQuery(slug);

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
      content: <VenueMapExplorer mapLayout={event.mapLayout} sectors={explorerSectors} />,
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
