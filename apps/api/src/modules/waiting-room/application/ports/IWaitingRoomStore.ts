export interface IWaitingRoomStore {
  addWaitingRoomMember(eventId: string, userId: string): Promise<void>;
  isWaitingRoomMember(eventId: string, userId: string): Promise<boolean>;
  getWaitingRoomMembers(eventId: string): Promise<string[]>;
  clearWaitingRoomMembers(eventId: string): Promise<void>;

  acquireOpenLock(eventId: string, ttlSeconds: number): Promise<boolean>;
  markQueueOpened(eventId: string, totalSeeded: number): Promise<void>;
  isQueueOpened(eventId: string): Promise<boolean>;
  getSeededCount(eventId: string): Promise<number>;

  enqueueBatch(eventId: string, entries: Array<{ userId: string; score: number }>): Promise<void>;
  enqueueLatecomer(eventId: string, userId: string, score: number): Promise<number>;
  getQueuePosition(eventId: string, userId: string): Promise<number | null>;
  getQueueSize(eventId: string): Promise<number>;
  popNextFromQueue(eventId: string, count: number): Promise<string[]>;

  addActiveBuyer(eventId: string, userId: string, ttlSeconds: number): Promise<void>;
  getActiveBuyersCount(eventId: string): Promise<number>;
  removeActiveBuyer(eventId: string, userId: string): Promise<void>;

  issueQueuePass(eventId: string, userId: string, token: string, ttlSeconds: number): Promise<void>;
  getQueuePass(eventId: string, userId: string): Promise<string | null>;
  validateQueuePass(eventId: string, userId: string, token: string): Promise<boolean>;
  revokeQueuePass(eventId: string, userId: string): Promise<void>;
}
