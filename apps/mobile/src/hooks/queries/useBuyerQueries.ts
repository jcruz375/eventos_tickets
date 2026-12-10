import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gql } from 'graphql-request';
import { mobileGraphQLClient } from '@/lib/graphql/client';
import type { ICachedWalletTicket } from '@/lib/wallet/offlineWalletStorage';

export interface IMobileEventSummary {
  id: string;
  title: string;
  slug: string;
  venueName: string;
  startsAt: string;
  coverUrl: string | null;
  status: string;
}

export interface IMobileSeat {
  id: string;
  code: string;
  rowLabel: string;
  colNumber: number;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  isBlocked: boolean;
}

export interface IMobileSector {
  id: string;
  name: string;
  kind: 'GENERAL_ADMISSION' | 'SEATED';
  capacity: number;
  availableCount: number;
  activeBatchPriceCents: number;
  seats: IMobileSeat[];
}

export interface IMobileEventDetail extends IMobileEventSummary {
  description: string;
  maxTicketsPerCpf: number;
  transferCutoffHours: number;
  sectors: IMobileSector[];
}

export interface IMobileOrder {
  id: string;
  eventId: string;
  status: string;
  totalCents: number;
  expiresAt: string;
  remainingSeconds: number;
}

export interface IMobilePaymentResult {
  id: string;
  orderId: string;
  method: 'PIX' | 'CARD';
  status: string;
  pixCopyPaste: string | null;
}

const PUBLISHED_EVENTS_QUERY = gql`
  query MobilePublishedEvents {
    events(page: 1, limit: 20) {
      items {
        id
        title
        slug
        venueName
        startsAt
        status
      }
    }
  }
`;

const EVENT_BY_SLUG_QUERY = gql`
  query MobileEventBySlug($slug: String!) {
    event(slug: $slug) {
      id
      title
      slug
      description
      venueName
      startsAt
      status
      maxTicketsPerCpf
      transferCutoffHours
      sectors {
        id
        name
        kind
        capacity
        availabilitySummary {
          availableCount
        }
        batches {
          priceCents
          status
        }
        seats {
          id
          code
          rowLabel
          colNumber
          status
          isBlocked
        }
      }
    }
  }
`;

const MY_TICKETS_QUERY = gql`
  query MobileMyTickets {
    myTickets {
      id
      eventId
      eventTitle
      eventVenueName
      eventStartsAt
      sectorId
      sectorName
      seatCode
      ownerName
      pricingTier
      status
      transferVersion
      totpSecret
      transferCutoffHours
    }
  }
`;

const RESERVE_TICKETS_MUTATION = gql`
  mutation MobileReserveTickets($input: ReserveTicketsInput!) {
    reserveTickets(input: $input) {
      id
      eventId
      status
      totalCents
      expiresAt
      remainingSeconds
    }
  }
`;

const CANCEL_RESERVATION_MUTATION = gql`
  mutation MobileCancelReservation($orderId: UUID!) {
    cancelReservation(orderId: $orderId) {
      id
      status
    }
  }
`;

const CREATE_PAYMENT_MUTATION = gql`
  mutation MobileStartCheckout($input: StartCheckoutInput!) {
    startCheckout(input: $input) {
      id
      orderId
      method
      status
      pixCopyPaste
    }
  }
`;

const TRANSFER_TICKET_MUTATION = gql`
  mutation MobileTransferTicket($input: TransferTicketInput!) {
    transferTicket(input: $input) {
      id
      ownerId
      ownerName
      transferVersion
      status
    }
  }
`;

export function usePublishedEventsQuery() {
  return useQuery<IMobileEventSummary[]>({
    queryKey: ['mobile', 'publishedEvents'],
    queryFn: async () => {
      const res = await mobileGraphQLClient.execute<{
        events: { items: IMobileEventSummary[] };
      }>(PUBLISHED_EVENTS_QUERY as unknown as Parameters<typeof mobileGraphQLClient.execute>[0]);
      return res.events.items;
    },
  });
}

export function useEventDetailQuery(slug: string) {
  return useQuery<IMobileEventDetail | null>({
    queryKey: ['mobile', 'event', slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const res = await mobileGraphQLClient.execute<{
        event: {
          id: string;
          title: string;
          slug: string;
          description: string;
          venueName: string;
          startsAt: string;
          status: string;
          maxTicketsPerCpf: number;
          transferCutoffHours: number;
          sectors: Array<{
            id: string;
            name: string;
            kind: 'GENERAL_ADMISSION' | 'SEATED';
            capacity: number;
            availabilitySummary?: { availableCount?: number } | null;
            batches?: Array<{ priceCents: number; status: string }>;
            seats: IMobileSeat[];
          }>;
        } | null;
      }>(EVENT_BY_SLUG_QUERY as unknown as Parameters<typeof mobileGraphQLClient.execute>[0], {
        slug,
      });
      if (!res.event) {
        return null;
      }
      return {
        ...res.event,
        coverUrl: null,
        sectors: res.event.sectors.map((s) => {
          const activeBatch = s.batches?.find((b) => b.status === 'ACTIVE') ?? s.batches?.[0];
          return {
            id: s.id,
            name: s.name,
            kind: s.kind,
            capacity: s.capacity,
            availableCount: s.availabilitySummary?.availableCount ?? s.capacity,
            activeBatchPriceCents: activeBatch?.priceCents ?? 0,
            seats: s.seats,
          };
        }),
      };
    },
  });
}

export function useMyTicketsQuery() {
  return useQuery<ICachedWalletTicket[]>({
    queryKey: ['mobile', 'myTickets'],
    queryFn: async () => {
      const res = await mobileGraphQLClient.execute<{ myTickets: ICachedWalletTicket[] }>(
        MY_TICKETS_QUERY as unknown as Parameters<typeof mobileGraphQLClient.execute>[0],
      );
      return res.myTickets;
    },
  });
}

export function useReserveTicketsMutation() {
  return useMutation<
    IMobileOrder,
    Error,
    {
      eventId: string;
      items: Array<{ sectorId: string; seatId?: string | null; pricingTier: 'FULL' | 'HALF' }>;
      queuePassToken?: string | null;
    }
  >({
    mutationFn: async (input) => {
      const headers: Record<string, string> = {
        'idempotency-key': `mobile-reserve-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      };
      if (input.queuePassToken) {
        headers['x-queue-pass'] = input.queuePassToken;
      }
      const res = await mobileGraphQLClient.execute<{ reserveTickets: IMobileOrder }>(
        RESERVE_TICKETS_MUTATION as unknown as Parameters<typeof mobileGraphQLClient.execute>[0],
        { input: { eventId: input.eventId, items: input.items } },
        headers,
      );
      return res.reserveTickets;
    },
  });
}

export function useCancelReservationMutation() {
  return useMutation<{ id: string; status: string }, Error, { orderId: string }>({
    mutationFn: async ({ orderId }) => {
      const res = await mobileGraphQLClient.execute<{
        cancelReservation: { id: string; status: string };
      }>(
        CANCEL_RESERVATION_MUTATION as unknown as Parameters<typeof mobileGraphQLClient.execute>[0],
        { orderId },
      );
      return res.cancelReservation;
    },
  });
}

export function useCreatePaymentMutation() {
  const queryClient = useQueryClient();
  return useMutation<IMobilePaymentResult, Error, { orderId: string; method: 'PIX' | 'CARD' }>({
    mutationFn: async ({ orderId, method }) => {
      const headers = {
        'idempotency-key': `mobile-pay-${orderId}-${method}`,
      };
      const res = await mobileGraphQLClient.execute<{ startCheckout: IMobilePaymentResult }>(
        CREATE_PAYMENT_MUTATION as unknown as Parameters<typeof mobileGraphQLClient.execute>[0],
        { input: { orderId, method } },
        headers,
      );
      return res.startCheckout;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['mobile', 'myTickets'] });
    },
  });
}

export function useTransferTicketMutation() {
  const queryClient = useQueryClient();
  return useMutation<
    { id: string; ownerId: string; ownerName: string; transferVersion: number; status: string },
    Error,
    { ticketId: string; recipientEmail?: string; recipientCpf?: string }
  >({
    mutationFn: async (input) => {
      const res = await mobileGraphQLClient.execute<{
        transferTicket: {
          id: string;
          ownerId: string;
          ownerName: string;
          transferVersion: number;
          status: string;
        };
      }>(TRANSFER_TICKET_MUTATION as unknown as Parameters<typeof mobileGraphQLClient.execute>[0], {
        input,
      });
      return res.transferTicket;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['mobile', 'myTickets'] });
    },
  });
}
