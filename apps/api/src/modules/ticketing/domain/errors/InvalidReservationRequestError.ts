import { DomainError } from '@/shared/domain/DomainError.js';

export class InvalidReservationRequestError extends DomainError {
  public constructor(message: string) {
    super(message, 'INVALID_RESERVATION_REQUEST', 400);
  }
}
