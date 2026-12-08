import {
  CancelReservationDocument,
  MyActiveReservationDocument,
  ReserveTicketsDocument,
  type CancelReservationMutation,
  type MyActiveReservationQuery,
  type ReserveTicketsInput,
  type ReserveTicketsMutation,
} from '@eventos/graphql';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { executeGraphQL } from '@/lib/graphql/client';

export const TICKETING_QUERY_KEYS = {
  ACTIVE_RESERVATION: (eventId: string) => ['ticketing', 'active-reservation', eventId] as const,
};

export function useMyActiveReservationQuery(
  eventId: string,
  enabled = true,
): UseQueryResult<MyActiveReservationQuery, Error> {
  return useQuery<MyActiveReservationQuery, Error>({
    queryKey: TICKETING_QUERY_KEYS.ACTIVE_RESERVATION(eventId),
    queryFn: () => executeGraphQL(MyActiveReservationDocument, { eventId }),
    enabled: Boolean(eventId) && enabled,
    retry: false,
  });
}

export interface IReserveTicketsVariables {
  input: ReserveTicketsInput;
  idempotencyKey?: string | null;
}

export function useReserveTicketsMutation(): UseMutationResult<
  ReserveTicketsMutation,
  Error,
  IReserveTicketsVariables
> {
  const queryClient = useQueryClient();
  return useMutation<ReserveTicketsMutation, Error, IReserveTicketsVariables>({
    mutationFn: ({ input, idempotencyKey }) =>
      executeGraphQL(
        ReserveTicketsDocument,
        { input },
        idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : {},
      ),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
      await queryClient.invalidateQueries({ queryKey: ['ticketing'] });
    },
  });
}

export function useCancelReservationMutation(): UseMutationResult<
  CancelReservationMutation,
  Error,
  string
> {
  const queryClient = useQueryClient();
  return useMutation<CancelReservationMutation, Error, string>({
    mutationFn: (orderId) => executeGraphQL(CancelReservationDocument, { orderId }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
      await queryClient.invalidateQueries({ queryKey: ['ticketing'] });
    },
  });
}
