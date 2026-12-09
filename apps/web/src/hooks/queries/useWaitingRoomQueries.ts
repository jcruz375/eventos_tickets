import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { IOrganizerLiveMetricsData } from '@/components/organisms/OrganizerLiveDashboard';
import { GRAPHQL_ENDPOINT, webGraphQLClient } from '@/lib/graphql/client';
import { subscribeGraphQLSse } from '@/lib/graphqlSseClient';
import {
  useWaitingRoomStore,
  type IQueueAnnouncementItem,
  type TQueuePhase,
} from '@/stores/useWaitingRoomStore';

interface IQueueStatusPayload {
  eventId: string;
  userId: string;
  phase: TQueuePhase;
  position: number | null;
  totalInQueue: number;
  etaSeconds: number | null;
  queuePassToken: string | null;
  announcements: IQueueAnnouncementItem[];
}

const JOIN_WAITING_ROOM_MUTATION = `
  mutation JoinWaitingRoom($eventId: UUID!) {
    joinWaitingRoom(eventId: $eventId) {
      eventId
      userId
      phase
      position
      totalInQueue
      etaSeconds
      queuePassToken
      announcements {
        id
        eventId
        authorId
        message
        createdAt
      }
    }
  }
`;

const QUEUE_STATUS_SUBSCRIPTION = `
  subscription QueueStatus($eventId: UUID!) {
    queueStatus(eventId: $eventId) {
      eventId
      userId
      phase
      position
      totalInQueue
      etaSeconds
      queuePassToken
      announcements {
        id
        eventId
        authorId
        message
        createdAt
      }
    }
  }
`;

const PUBLISH_ANNOUNCEMENT_MUTATION = `
  mutation PublishQueueAnnouncement($eventId: UUID!, $message: String!) {
    publishQueueAnnouncement(eventId: $eventId, message: $message) {
      id
      eventId
      authorId
      message
      createdAt
    }
  }
`;

const ORGANIZER_LIVE_METRICS_SUBSCRIPTION = `
  subscription OrganizerLiveMetrics($eventId: UUID!) {
    organizerLiveMetrics(eventId: $eventId) {
      eventId
      salesPerMinute
      queueSize
      reservedStockCount
      abandonmentRate
      updatedAt
    }
  }
`;

export function useJoinWaitingRoomMutation(): UseMutationResult<
  IQueueStatusPayload,
  Error,
  string
> {
  return useMutation({
    mutationFn: async (eventId: string): Promise<IQueueStatusPayload> => {
      const response = await webGraphQLClient.request<{ joinWaitingRoom: IQueueStatusPayload }>(
        JOIN_WAITING_ROOM_MUTATION,
        { eventId },
      );
      return response.joinWaitingRoom;
    },
    onSuccess: (data) => {
      useWaitingRoomStore.getState().SET_QUEUE_STATUS(data);
    },
  });
}

export function useQueueStatusSubscription(eventId: string | undefined, enabled: boolean): void {
  useEffect(() => {
    if (!enabled || !eventId) {
      return;
    }

    const unsubscribe = subscribeGraphQLSse<{ queueStatus: IQueueStatusPayload }>(
      GRAPHQL_ENDPOINT,
      {
        query: QUEUE_STATUS_SUBSCRIPTION,
        variables: { eventId },
        onData: (data) => {
          useWaitingRoomStore.getState().SET_QUEUE_STATUS(data.queueStatus);
        },
        onStatusChange: (status) => {
          useWaitingRoomStore.getState().SET_CONNECTION_STATUS(status);
        },
      },
    );

    return () => {
      unsubscribe();
    };
  }, [eventId, enabled]);
}

export function usePublishQueueAnnouncementMutation(): UseMutationResult<
  IQueueAnnouncementItem,
  Error,
  { eventId: string; message: string }
> {
  return useMutation({
    mutationFn: async (input: {
      eventId: string;
      message: string;
    }): Promise<IQueueAnnouncementItem> => {
      const response = await webGraphQLClient.request<{
        publishQueueAnnouncement: IQueueAnnouncementItem;
      }>(PUBLISH_ANNOUNCEMENT_MUTATION, input);
      return response.publishQueueAnnouncement;
    },
  });
}

export function useOrganizerLiveMetricsSubscription(
  eventId: string | undefined,
  enabled: boolean,
): IOrganizerLiveMetricsData {
  const [metrics, setMetrics] = useState<IOrganizerLiveMetricsData>({
    eventId: eventId ?? '',
    salesPerMinute: 0,
    queueSize: 0,
    reservedStockCount: 0,
    abandonmentRate: 0,
    updatedAt: '',
  });

  useEffect(() => {
    if (!enabled || !eventId) {
      return;
    }

    const unsubscribe = subscribeGraphQLSse<{ organizerLiveMetrics: IOrganizerLiveMetricsData }>(
      GRAPHQL_ENDPOINT,
      {
        query: ORGANIZER_LIVE_METRICS_SUBSCRIPTION,
        variables: { eventId },
        onData: (data) => {
          setMetrics(data.organizerLiveMetrics);
        },
      },
    );

    return () => {
      unsubscribe();
    };
  }, [eventId, enabled]);

  return metrics;
}
