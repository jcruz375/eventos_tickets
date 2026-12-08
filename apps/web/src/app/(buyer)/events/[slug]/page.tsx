import { EventBySlugDocument } from '@eventos/graphql';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';
import { EventDetailView } from '@/features/catalog/components/EventDetailView';
import { getEventBySlugQueryOptions } from '@/hooks/queries/useCatalogQueries';
import { createServerQueryClient, executeServerGraphQL } from '@/lib/graphql/server';

export interface IBuyerEventDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function BuyerEventDetailPage({
  params,
}: IBuyerEventDetailPageProps): Promise<ReactElement> {
  const { slug } = await params;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const queryClient = createServerQueryClient();

  let hasEvent = true;
  try {
    const result = await queryClient.fetchQuery(
      getEventBySlugQueryOptions(slug, () =>
        executeServerGraphQL(EventBySlugDocument, { slug }, cookieHeader || undefined),
      ),
    );
    if (!result.event) {
      hasEvent = false;
    }
  } catch {
    // Permite fallback no client caso a API esteja indisponível durante SSR
  }

  if (!hasEvent) {
    notFound();
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <EventDetailView slug={slug} />
    </HydrationBoundary>
  );
}
