import { DomainError } from '@/shared/domain/DomainError.js';

export class EventSalesNotOpenError extends DomainError {
  public constructor(message = 'As vendas deste evento ainda não estão abertas.') {
    super(message, 'EVENT_SALES_NOT_OPEN', 409);
  }
}
