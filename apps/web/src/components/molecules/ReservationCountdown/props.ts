export interface IReservationCountdownProps {
  expiresAtIso: string;
  onExpire?: () => void;
}
