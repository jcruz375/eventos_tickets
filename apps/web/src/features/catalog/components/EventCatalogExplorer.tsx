'use client';

import type { EventsQuery } from '@eventos/graphql';
import { useState, type FormEvent, type ReactElement } from 'react';
import { BaseAlert } from '@/components/atoms/BaseAlert';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseInput } from '@/components/atoms/BaseInput';
import { EventCard } from '@/components/organisms/EventCard';
import { usePublicEventsQuery } from '@/hooks/queries/useCatalogQueries';
import { createBem } from '@/utils/bem';
import styles from './EventCatalogExplorer.module.scss';

const bem = createBem(styles, 'event-catalog-explorer');
const PAGE_LIMIT = 12;

type TEventListItem = EventsQuery['events']['items'][number];

function getMinPriceCents(event: TEventListItem): number | null {
  let min: number | null = null;
  for (const sector of event.sectors) {
    for (const batch of sector.batches) {
      if (min === null || batch.priceCents < min) {
        min = batch.priceCents;
      }
    }
  }
  return min;
}

export interface IEventCatalogExplorerProps {
  initialPage?: number;
  initialSearch?: string;
}

export function EventCatalogExplorer({
  initialPage = 1,
  initialSearch = '',
}: IEventCatalogExplorerProps): ReactElement {
  const [page, setPage] = useState<number>(initialPage);
  const [searchInput, setSearchInput] = useState<string>(initialSearch);
  const [appliedSearch, setAppliedSearch] = useState<string>(initialSearch);

  const { data, isLoading, isError } = usePublicEventsQuery({
    page,
    limit: PAGE_LIMIT,
    search: appliedSearch || undefined,
  });

  const rootClassName: string = bem.block();
  const headerClassName: string = bem.element('header');
  const titleClassName: string = bem.element('title');
  const searchClassName: string = bem.element('search');
  const searchInputClassName: string = bem.element('search-input');
  const gridClassName: string = bem.element('grid');
  const paginationClassName: string = bem.element('pagination');
  const pageInfoClassName: string = bem.element('page-info');
  const emptyClassName: string = bem.element('empty');

  const handleSearchInputChange = (value: string): void => {
    setSearchInput(value);
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handlePrevPage = (): void => {
    setPage((prev) => Math.max(1, prev - 1));
  };

  const handleNextPage = (): void => {
    const totalPages = data?.events.totalPages ?? 1;
    setPage((prev) => Math.min(totalPages, prev + 1));
  };

  const items = data?.events.items ?? [];
  const totalPages = data?.events.totalPages ?? 1;

  const cards: ReactElement[] = items.map((event) => (
    <EventCard
      key={event.id}
      title={event.title}
      slug={event.slug}
      venueName={event.venueName}
      startsAt={event.startsAt}
      status={event.status}
      coverImageUrl={event.coverImageUrl}
      minPriceCents={getMinPriceCents(event)}
    />
  ));

  let contentNode: ReactElement;
  if (isError) {
    contentNode = (
      <BaseAlert
        variant="warning"
        message="Não foi possível carregar os eventos no momento. Verifique se a API está ativa."
      />
    );
  } else if (isLoading) {
    contentNode = <div className={emptyClassName}>Carregando eventos...</div>;
  } else if (items.length === 0) {
    contentNode = (
      <div className={emptyClassName}>
        Nenhum evento encontrado. Tente outro termo de busca ou volte mais tarde.
      </div>
    );
  } else {
    contentNode = <div className={gridClassName}>{cards}</div>;
  }

  return (
    <section className={rootClassName}>
      <div className={headerClassName}>
        <h1 className={titleClassName}>Próximos Eventos</h1>
        <form className={searchClassName} onSubmit={handleSearchSubmit}>
          <div className={searchInputClassName}>
            <BaseInput
              id="catalog-search"
              name="search"
              placeholder="Buscar por nome do evento ou local..."
              value={searchInput}
              onChange={handleSearchInputChange}
            />
          </div>
          <BaseButton type="submit" label="Buscar" variant="primary" />
        </form>
      </div>

      {contentNode}

      <div className={paginationClassName}>
        <BaseButton
          label="Anterior"
          variant="secondary"
          isDisabled={page <= 1}
          onClick={handlePrevPage}
        />
        <span className={pageInfoClassName}>
          Página {page} de {totalPages}
        </span>
        <BaseButton
          label="Próxima"
          variant="secondary"
          isDisabled={page >= totalPages}
          onClick={handleNextPage}
        />
      </div>
    </section>
  );
}
