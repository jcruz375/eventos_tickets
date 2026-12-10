import { useEffect, useState } from 'react';
import type { ICheckinConflictAlertData } from '@/components/organisms/OrganizerLiveDashboard';
import { GRAPHQL_ENDPOINT, webGraphQLClient } from '@/lib/graphql/client';
import { subscribeGraphQLSse } from '@/lib/graphqlSseClient';

const EVENT_CHECKIN_CONFLICTS_QUERY = `
  query EventCheckinConflicts($eventId: UUID!) {
    eventCheckinConflicts(eventId: $eventId) {
      id
      eventId
      ticketId
      firstGate
      firstScannedAt
      secondGate
      secondScannedAt
      detectedAt
    }
  }
`;

const CHECKIN_CONFLICT_ALERT_SUBSCRIPTION = `
  subscription CheckinConflictAlert($eventId: UUID!) {
    checkinConflictAlert(eventId: $eventId) {
      id
      eventId
      ticketId
      firstGate
      firstScannedAt
      secondGate
      secondScannedAt
      detectedAt
    }
  }
`;

export function useEventCheckinConflicts(
  eventId: string,
  isEnabled: boolean,
): readonly ICheckinConflictAlertData[] {
  const [conflicts, setConflicts] = useState<readonly ICheckinConflictAlertData[]>([]);

  useEffect(() => {
    if (!isEnabled || !eventId) {
      return;
    }

    let isCancelled = false;

    void webGraphQLClient
      .request<{ eventCheckinConflicts: ICheckinConflictAlertData[] }>(
        EVENT_CHECKIN_CONFLICTS_QUERY,
        { eventId },
      )
      .then((res) => {
        if (!isCancelled && Array.isArray(res.eventCheckinConflicts)) {
          setConflicts(res.eventCheckinConflicts);
        }
      })
      .catch(() => undefined);

    const unsubscribe = subscribeGraphQLSse<{ checkinConflictAlert: ICheckinConflictAlertData }>(
      GRAPHQL_ENDPOINT,
      {
        query: CHECKIN_CONFLICT_ALERT_SUBSCRIPTION,
        variables: { eventId },
        onData: (payload) => {
          const alert = payload.checkinConflictAlert;
          if (!alert) {
            return;
          }
          setConflicts((prev) => {
            if (prev.some((item) => item.id === alert.id)) {
              return prev;
            }
            return [alert, ...prev];
          });
        },
      },
    );

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, [eventId, isEnabled]);

  return conflicts;
}
