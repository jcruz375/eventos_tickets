export interface IOrganizerLiveMetricsData {
  eventId: string;
  salesPerMinute: number;
  queueSize: number;
  reservedStockCount: number;
  abandonmentRate: number;
  updatedAt: string;
}

export interface IOrganizerLiveDashboardProps {
  eventTitle: string;
  metrics: IOrganizerLiveMetricsData;
  onPublishAnnouncement: (message: string) => Promise<void> | void;
  isPublishing?: boolean;
}
