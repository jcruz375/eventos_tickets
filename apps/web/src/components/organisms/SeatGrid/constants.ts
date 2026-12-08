import { SeatStatus } from '@eventos/graphql';

export const SEAT_STATUS_LABELS: Record<SeatStatus, string> = {
  [SeatStatus.Available]: 'Disponível',
  [SeatStatus.Reserved]: 'Reservado',
  [SeatStatus.Sold]: 'Vendido',
  [SeatStatus.Blocked]: 'Bloqueado',
};
