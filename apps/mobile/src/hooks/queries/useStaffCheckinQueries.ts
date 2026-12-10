import {
  useMutation,
  useQuery,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { gql } from 'graphql-request';
import type { IOfflineCheckinTicket } from '@/lib/checkin/offlineCheckinDb';
import { graphqlRequest } from '@/lib/graphql/client';
import type { IStaffConflictAlert } from '@/stores/staffCheckin/types';

export interface IStaffEventSummary {
  id: string;
  title: string;
  slug: string;
  venueName: string;
  startsAt: string;
  sectors: Array<{ id: string; name: string }>;
}

export interface IDownloadBundleResponse {
  downloadEventCheckinBundle: {
    eventId: string;
    eventTitle: string;
    generatedAt: string;
    tickets: IOfflineCheckinTicket[];
  };
}

export interface ISyncOfflineScanInput {
  clientScanId: string;
  ticketId: string;
  gateName: string;
  gateSectorId: string;
  scannedAt: string;
}

export interface ISyncOfflineResponse {
  syncOfflineCheckins: {
    syncedCount: number;
    nextCursor: string;
    results: Array<{
      clientScanId: string;
      ticketId: string;
      result: string;
      wasDuplicate: boolean;
    }>;
    conflicts: IStaffConflictAlert[];
    deltaTickets: IOfflineCheckinTicket[];
  };
}

const STAFF_EVENTS_QUERY = gql`
  query StaffEventsList {
    publicEvents(limit: 20, offset: 0) {
      items {
        id
        title
        slug
        venueName
        startsAt
        sectors {
          id
          name
        }
      }
    }
  }
`;

const DOWNLOAD_BUNDLE_QUERY = gql`
  query DownloadEventCheckinBundle($eventId: UUID!) {
    downloadEventCheckinBundle(eventId: $eventId) {
      eventId
      eventTitle
      generatedAt
      tickets {
        ticketId
        eventId
        sectorId
        sectorName
        seatId
        ownerName
        pricingTier
        status
        totpSecret
        transferVersion
        checkedInAt
        checkedInGate
      }
    }
  }
`;

const SYNC_OFFLINE_MUTATION = gql`
  mutation SyncOfflineCheckins(
    $eventId: UUID!
    $sinceCursor: DateTime
    $scans: [OfflineCheckinScanInput!]!
  ) {
    syncOfflineCheckins(eventId: $eventId, sinceCursor: $sinceCursor, scans: $scans) {
      syncedCount
      nextCursor
      results {
        clientScanId
        ticketId
        result
        wasDuplicate
      }
      conflicts {
        id
        eventId
        ticketId
        firstGate
        firstScannedAt
        secondGate
        secondScannedAt
        detectedAt
      }
      deltaTickets {
        ticketId
        eventId
        sectorId
        sectorName
        seatId
        ownerName
        pricingTier
        status
        totpSecret
        transferVersion
        checkedInAt
        checkedInGate
      }
    }
  }
`;

export function useStaffEventsQuery(): UseQueryResult<IStaffEventSummary[]> {
  return useQuery({
    queryKey: ['staff-events'],
    queryFn: async () => {
      const res = await graphqlRequest<{
        publicEvents: { items: IStaffEventSummary[] };
      }>(STAFF_EVENTS_QUERY);
      return res.publicEvents.items;
    },
  });
}

export async function fetchEventCheckinBundle(
  eventId: string,
): Promise<IDownloadBundleResponse['downloadEventCheckinBundle']> {
  const res = await graphqlRequest<IDownloadBundleResponse>(DOWNLOAD_BUNDLE_QUERY, { eventId });
  return res.downloadEventCheckinBundle;
}

export async function syncOfflineCheckinsBatch(variables: {
  eventId: string;
  sinceCursor: string | null;
  scans: readonly ISyncOfflineScanInput[];
}): Promise<ISyncOfflineResponse['syncOfflineCheckins']> {
  const res = await graphqlRequest<ISyncOfflineResponse>(SYNC_OFFLINE_MUTATION, variables);
  return res.syncOfflineCheckins;
}

export function useDownloadCheckinBundleMutation(): UseMutationResult<
  IDownloadBundleResponse['downloadEventCheckinBundle'],
  Error,
  string
> {
  return useMutation({
    mutationFn: (eventId: string) => fetchEventCheckinBundle(eventId),
  });
}
