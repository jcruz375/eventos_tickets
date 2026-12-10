export interface IOrganizerLiveMetricsData {
  eventId: string;
  salesPerMinute: number;
  queueSize: number;
  reservedStockCount: number;
  abandonmentRate: number;
  updatedAt: string;
}

export interface ICheckinConflictAlertData {
  id: string;
  eventId: string;
  ticketId: string;
  firstGate: string;
  firstScannedAt: string;
  secondGate: string;
  secondScannedAt: string;
  detectedAt: string;
}

export interface IOrganizerLiveDashboardProps {
  eventTitle: string;
  metrics: IOrganizerLiveMetricsData;
  conflicts?: readonly ICheckinConflictAlertData[];
  onPublishAnnouncement: (message: string) => Promise<void> | void;
  isPublishing?: boolean;
}
