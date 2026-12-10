export interface IAntifraudTicketingPort {
  updateOrderFraudStatus(
    orderId: string,
    fraudStatus: 'CLEAR' | 'FLAGGED' | 'BLOCKED',
  ): Promise<void>;
}
