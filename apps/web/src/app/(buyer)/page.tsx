import { EventsDocument } from '@eventos/graphql';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { EventCatalogExplorer } from '@/features/catalog/components/EventCatalogExplorer';
import { getPublicEventsQueryOptions } from '@/hooks/queries/useCatalogQueries';
import { createServerQueryClient, executeServerGraphQL } from '@/lib/graphql/server';

const DEFAULT_PAGE_LIMIT = 12;

export interface IBuyerHomePageProps {
  searchParams: Promise<{ page?: string; search?: string }>;
}

export default async function BuyerHomePage({
  searchParams,
}: IBuyerHomePageProps): Promise<ReactElement> {
  const resolvedParams = await searchParams;
  const page = Math.max(1, Number.parseInt(resolvedParams.page ?? '1', 10) || 1);
  const search = resolvedParams.search?.trim() ?? '';

  const queryClient = createServerQueryClient();

  try {
    await queryClient.prefetchQuery(
      getPublicEventsQueryOptions({ page, limit: DEFAULT_PAGE_LIMIT, search }, () =>
        executeServerGraphQL(EventsDocument, {
          page,
          limit: DEFAULT_PAGE_LIMIT,
          filter: search ? { search } : undefined,
        }),
      ),
    );
  } catch {
    // Fallback amigável quando a API não está disponível em build/SSR offline
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <EventCatalogExplorer initialPage={page} initialSearch={search} />
    </HydrationBoundary>
  );
}
