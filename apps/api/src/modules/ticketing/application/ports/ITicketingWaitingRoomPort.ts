export interface ITicketingWaitingRoomPort {
  isQueueModeActive(eventId: string): Promise<boolean>;
  validateQueuePass(input: {
    eventId: string;
    userId: string;
    queuePassToken: string | null;
  }): Promise<void>;
}
