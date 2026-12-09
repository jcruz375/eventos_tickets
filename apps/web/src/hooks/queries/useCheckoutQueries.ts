import {
  CancelAndRefundOrderDocument,
  EventOrdersDocument,
  MyOrdersDocument,
  MyTicketsDocument,
  OrderByIdDocument,
  OrderPaymentDocument,
  PaymentStatus,
  StartCheckoutDocument,
  type CancelAndRefundOrderInput,
  type CancelAndRefundOrderMutation,
  type EventOrdersQuery,
  type MyOrdersQuery,
  type MyTicketsQuery,
  type OrderByIdQuery,
  type OrderPaymentQuery,
  type StartCheckoutInput,
  type StartCheckoutMutation,
} from '@eventos/graphql';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { executeGraphQL } from '@/lib/graphql/client';

export const CHECKOUT_QUERY_KEYS = {
  ORDER: (orderId: string) => ['checkout', 'order', orderId] as const,
  PAYMENT: (orderId: string) => ['checkout', 'payment', orderId] as const,
  MY_ORDERS: () => ['checkout', 'my-orders'] as const,
  MY_TICKETS: () => ['checkout', 'my-tickets'] as const,
  EVENT_ORDERS: (eventId: string) => ['checkout', 'event-orders', eventId] as const,
};

export function useOrderByIdQuery(
  orderId: string,
  enabled = true,
): UseQueryResult<OrderByIdQuery, Error> {
  return useQuery<OrderByIdQuery, Error>({
    queryKey: CHECKOUT_QUERY_KEYS.ORDER(orderId),
    queryFn: () => executeGraphQL(OrderByIdDocument, { id: orderId }),
    enabled: Boolean(orderId) && enabled,
    retry: false,
  });
}

export function useOrderPaymentQuery(
  orderId: string,
  enabled = true,
): UseQueryResult<OrderPaymentQuery, Error> {
  return useQuery<OrderPaymentQuery, Error>({
    queryKey: CHECKOUT_QUERY_KEYS.PAYMENT(orderId),
    queryFn: () => executeGraphQL(OrderPaymentDocument, { orderId }),
    enabled: Boolean(orderId) && enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.orderPayment?.status;
      return status === PaymentStatus.Pending ? 2000 : false;
    },
  });
}

export interface IStartCheckoutVariables {
  input: StartCheckoutInput;
  idempotencyKey?: string | null;
}

export function useStartCheckoutMutation(): UseMutationResult<
  StartCheckoutMutation,
  Error,
  IStartCheckoutVariables
> {
  const queryClient = useQueryClient();
  return useMutation<StartCheckoutMutation, Error, IStartCheckoutVariables>({
    mutationFn: ({ input, idempotencyKey }) =>
      executeGraphQL(
        StartCheckoutDocument,
        { input },
        idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : {},
      ),
    onSuccess: async (_data, variables): Promise<void> => {
      await queryClient.invalidateQueries({
        queryKey: CHECKOUT_QUERY_KEYS.PAYMENT(variables.input.orderId),
      });
      await queryClient.invalidateQueries({
        queryKey: CHECKOUT_QUERY_KEYS.ORDER(variables.input.orderId),
      });
    },
  });
}

export function useMyOrdersQuery(enabled = true): UseQueryResult<MyOrdersQuery, Error> {
  return useQuery<MyOrdersQuery, Error>({
    queryKey: CHECKOUT_QUERY_KEYS.MY_ORDERS(),
    queryFn: () => executeGraphQL(MyOrdersDocument, {}),
    enabled,
  });
}

export function useMyTicketsQuery(enabled = true): UseQueryResult<MyTicketsQuery, Error> {
  return useQuery<MyTicketsQuery, Error>({
    queryKey: CHECKOUT_QUERY_KEYS.MY_TICKETS(),
    queryFn: () => executeGraphQL(MyTicketsDocument, {}),
    enabled,
  });
}

export function useEventOrdersQuery(
  eventId: string,
  enabled = true,
): UseQueryResult<EventOrdersQuery, Error> {
  return useQuery<EventOrdersQuery, Error>({
    queryKey: CHECKOUT_QUERY_KEYS.EVENT_ORDERS(eventId),
    queryFn: () => executeGraphQL(EventOrdersDocument, { eventId }),
    enabled: Boolean(eventId) && enabled,
  });
}

export function useCancelAndRefundOrderMutation(
  eventId: string,
): UseMutationResult<CancelAndRefundOrderMutation, Error, CancelAndRefundOrderInput> {
  const queryClient = useQueryClient();
  return useMutation<CancelAndRefundOrderMutation, Error, CancelAndRefundOrderInput>({
    mutationFn: (input) => executeGraphQL(CancelAndRefundOrderDocument, { input }),
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: ['catalog'] });
      await queryClient.invalidateQueries({ queryKey: ['ticketing'] });
      await queryClient.invalidateQueries({ queryKey: CHECKOUT_QUERY_KEYS.EVENT_ORDERS(eventId) });
    },
  });
}

export interface ITransferTicketInput {
  ticketId: string;
  recipientEmail?: string;
  recipientCpf?: string;
}

export interface ITransferTicketResult {
  transferTicket: {
    id: string;
    ownerId: string;
    ownerName: string;
    transferVersion: number;
    status: string;
  };
}

const TRANSFER_TICKET_MUTATION = `
  mutation TransferTicket($input: TransferTicketInput!) {
    transferTicket(input: $input) {
      id
      ownerId
      ownerName
      transferVersion
      status
    }
  }
`;

export function useTransferTicketMutation(): UseMutationResult<
  ITransferTicketResult,
  Error,
  ITransferTicketInput
> {
  const queryClient = useQueryClient();
  return useMutation<ITransferTicketResult, Error, ITransferTicketInput>({
    mutationFn: (input) =>
      executeGraphQL(TRANSFER_TICKET_MUTATION as unknown as Parameters<typeof executeGraphQL>[0], {
        input,
      }) as Promise<ITransferTicketResult>,
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey: CHECKOUT_QUERY_KEYS.MY_TICKETS() });
    },
  });
}
