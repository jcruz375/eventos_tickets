import { DomainError } from '@/shared/domain/DomainError.js';

export class SeatUnavailableError extends DomainError {
  public constructor(seatId: string, message = 'Assento indisponível para reserva.') {
    super(message, 'SEAT_UNAVAILABLE', 409, { seatId });
  }
}
