import {
  CreateEventDocument,
  CreateSectorDocument,
  CreateTicketBatchDocument,
  DeleteSectorDocument,
  DeleteTicketBatchDocument,
  EventByIdDocument,
  EventBySlugDocument,
  EventsDocument,
  GenerateSectorSeatsDocument,
  MyEventsDocument,
  PublishEventDocument,
  UpdateEventDocument,
  UpdateSectorDocument,
  UpdateTicketBatchDocument,
  type CreateEventInput,
  type CreateEventMutation,
  type CreateSectorInput,
  type CreateSectorMutation,
  type CreateTicketBatchInput,
  type CreateTicketBatchMutation,
  type DeleteSectorMutation,
  type DeleteTicketBatchMutation,
  type EventByIdQuery,
  type EventBySlugQuery,
  type EventsQuery,
  type GenerateSectorSeatsMutation,
  type GridConfigInput,
  type MyEventsQuery,
  type PublishEventMutation,
  type UpdateEventInput,
  type UpdateEventMutation,
  type UpdateSectorInput,
  type UpdateSectorMutation,
  type UpdateTicketBatchInput,
  type UpdateTicketBatchMutation,
} from '@eventos/graphql';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryOptions,
  type UseQueryResult,
} from '@tanstack/react-query';
import { executeGraphQL } from '@/lib/graphql/client';

export const CATALOG_QUERY_KEYS = {
  EVENTS: (page: number, limit: number, search?: string) =>
    ['catalog', 'events', page, limit, search ?? ''] as const,
  EVENT_BY_SLUG: (slug: string) => ['catalog', 'event-by-slug', slug] as const,
  EVENT_BY_ID: (id: string) => ['catalog', 'event-by-id', id] as const,
  MY_EVENTS: (page: number, limit: number) => ['catalog', 'my-events', page, limit] as const,
};

export function getPublicEventsQueryOptions(
  params: { page: number; limit: number; search?: string },
  fetcher: () => Promise<EventsQuery> = () =>
    executeGraphQL(EventsDocument, {
      page: params.page,
      limit: params.limit,
      filter: params.search ? { search: params.search } : undefined,
    }),
): UseQueryOptions<EventsQuery, Error> {
  return {
    queryKey: CATALOG_QUERY_KEYS.EVENTS(params.page, params.limit, params.search),
    queryFn: fetcher,
  };
}

export function getEventBySlugQueryOptions(
  slug: string,
  fetcher: () => Promise<EventBySlugQuery> = () => executeGraphQL(EventBySlugDocument, { slug }),
): UseQueryOptions<EventBySlugQuery, Error> {
  return {
    queryKey: CATALOG_QUERY_KEYS.EVENT_BY_SLUG(slug),
    queryFn: fetcher,
  };
}

export function usePublicEventsQuery(params: {
  page: number;
  limit: number;
  search?: string;
}): UseQueryResult<EventsQuery, Error> {
  return useQuery(getPublicEventsQueryOptions(params));
}

export function useEventBySlugQuery(slug: string): UseQueryResult<EventBySlugQuery, Error> {
  return useQuery(getEventBySlugQueryOptions(slug));
}

export function useEventByIdQuery(id: string): UseQueryResult<EventByIdQuery, Error> {
  return useQuery<EventByIdQuery, Error>({
    queryKey: CATALOG_QUERY_KEYS.EVENT_BY_ID(id),
    queryFn: () => executeGraphQL(EventByIdDocument, { id }),
    enabled: Boolean(id),
  });
}

export function useMyEventsQuery(page = 1, limit = 20): UseQueryResult<MyEventsQuery, Error> {
  return useQuery<MyEventsQuery, Error>({
    queryKey: CATALOG_QUERY_KEYS.MY_EVENTS(page, limit),
    queryFn: () => executeGraphQL(MyEventsDocument, { page, limit }),
  });
}

export function useCreateEventMutation(): UseMutationResult<
  CreateEventMutation,
  Error,
  CreateEventInput
> {
  const queryClient = useQueryClient();
  return useMutation<CreateEventMutation, Error, CreateEventInput>({
    mutationFn: (input) => executeGraphQL(CreateEventDocument, { input }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

export function useUpdateEventMutation(
  eventId: string,
): UseMutationResult<UpdateEventMutation, Error, UpdateEventInput> {
  const queryClient = useQueryClient();
  return useMutation<UpdateEventMutation, Error, UpdateEventInput>({
    mutationFn: (input) => executeGraphQL(UpdateEventDocument, { id: eventId, input }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

export function usePublishEventMutation(): UseMutationResult<PublishEventMutation, Error, string> {
  const queryClient = useQueryClient();
  return useMutation<PublishEventMutation, Error, string>({
    mutationFn: (id) => executeGraphQL(PublishEventDocument, { id }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

export function useCreateSectorMutation(): UseMutationResult<
  CreateSectorMutation,
  Error,
  CreateSectorInput
> {
  const queryClient = useQueryClient();
  return useMutation<CreateSectorMutation, Error, CreateSectorInput>({
    mutationFn: (input) => executeGraphQL(CreateSectorDocument, { input }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

export function useUpdateSectorMutation(): UseMutationResult<
  UpdateSectorMutation,
  Error,
  { id: string; input: UpdateSectorInput }
> {
  const queryClient = useQueryClient();
  return useMutation<UpdateSectorMutation, Error, { id: string; input: UpdateSectorInput }>({
    mutationFn: ({ id, input }) => executeGraphQL(UpdateSectorDocument, { id, input }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

export function useDeleteSectorMutation(): UseMutationResult<DeleteSectorMutation, Error, string> {
  const queryClient = useQueryClient();
  return useMutation<DeleteSectorMutation, Error, string>({
    mutationFn: (id) => executeGraphQL(DeleteSectorDocument, { id }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

export function useGenerateSectorSeatsMutation(): UseMutationResult<
  GenerateSectorSeatsMutation,
  Error,
  { sectorId: string; gridConfig: GridConfigInput }
> {
  const queryClient = useQueryClient();
  return useMutation<
    GenerateSectorSeatsMutation,
    Error,
    { sectorId: string; gridConfig: GridConfigInput }
  >({
    mutationFn: ({ sectorId, gridConfig }) =>
      executeGraphQL(GenerateSectorSeatsDocument, { sectorId, gridConfig }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

export function useCreateTicketBatchMutation(): UseMutationResult<
  CreateTicketBatchMutation,
  Error,
  CreateTicketBatchInput
> {
  const queryClient = useQueryClient();
  return useMutation<CreateTicketBatchMutation, Error, CreateTicketBatchInput>({
    mutationFn: (input) => executeGraphQL(CreateTicketBatchDocument, { input }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

export function useUpdateTicketBatchMutation(): UseMutationResult<
  UpdateTicketBatchMutation,
  Error,
  { id: string; input: UpdateTicketBatchInput }
> {
  const queryClient = useQueryClient();
  return useMutation<
    UpdateTicketBatchMutation,
    Error,
    { id: string; input: UpdateTicketBatchInput }
  >({
    mutationFn: ({ id, input }) => executeGraphQL(UpdateTicketBatchDocument, { id, input }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

export function useDeleteTicketBatchMutation(): UseMutationResult<
  DeleteTicketBatchMutation,
  Error,
  string
> {
  const queryClient = useQueryClient();
  return useMutation<DeleteTicketBatchMutation, Error, string>({
    mutationFn: (id) => executeGraphQL(DeleteTicketBatchDocument, { id }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}
