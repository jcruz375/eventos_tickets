import { randomUUID } from 'node:crypto';
import {
  MAX_BATCH_NAME_LENGTH,
  MIN_BATCH_NAME_LENGTH,
  type TTicketBatchStatus,
} from '@/modules/catalog/domain/constants.js';
import { InvalidBatchConfigError } from '@/modules/catalog/domain/errors/InvalidBatchConfigError.js';
import { Money } from '@/modules/catalog/domain/value-objects/Money.js';
import { Entity } from '@/shared/domain/Entity.js';

export interface ITicketBatchProps {
  sectorId: string;
  name: string;
  sortOrder: number;
  price: Money;
  capacity: number;
  reservedCount: number;
  soldCount: number;
  status: TTicketBatchStatus;
  startsAt: Date | null;
  endsAt: Date | null;
}

export interface ICreateTicketBatchProps {
  sectorId: string;
  name: string;
  sortOrder: number;
  priceCents: number;
  capacity: number;
  startsAt?: Date | null;
  endsAt?: Date | null;
}

export interface IUpdateTicketBatchProps {
  name?: string;
  sortOrder?: number;
  priceCents?: number;
  capacity?: number;
  startsAt?: Date | null;
  endsAt?: Date | null;
}

function validateBatchName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length < MIN_BATCH_NAME_LENGTH || trimmed.length > MAX_BATCH_NAME_LENGTH) {
    throw new InvalidBatchConfigError(
      `Nome do lote deve ter entre ${MIN_BATCH_NAME_LENGTH} e ${MAX_BATCH_NAME_LENGTH} caracteres.`,
    );
  }
  return trimmed;
}

function validateBatchWindow(startsAt: Date | null, endsAt: Date | null): void {
  if (startsAt && Number.isNaN(startsAt.getTime())) {
    throw new InvalidBatchConfigError('Data de início do lote inválida.');
  }
  if (endsAt && Number.isNaN(endsAt.getTime())) {
    throw new InvalidBatchConfigError('Data de término do lote inválida.');
  }
  if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
    throw new InvalidBatchConfigError('A data de término do lote deve ser posterior ao início.');
  }
}

export class TicketBatch extends Entity<ITicketBatchProps> {
  private constructor(props: ITicketBatchProps, id: string) {
    super(props, id);
  }

  public static create(input: ICreateTicketBatchProps, id: string = randomUUID()): TicketBatch {
    const name = validateBatchName(input.name);
    if (!Number.isInteger(input.sortOrder) || input.sortOrder < 1) {
      throw new InvalidBatchConfigError('A ordem do lote deve ser um inteiro >= 1.');
    }
    if (!Number.isInteger(input.capacity) || input.capacity < 1) {
      throw new InvalidBatchConfigError('A capacidade do lote deve ser um inteiro >= 1.');
    }

    const price = Money.fromCents(input.priceCents);
    const startsAt = input.startsAt ?? null;
    const endsAt = input.endsAt ?? null;
    validateBatchWindow(startsAt, endsAt);

    const status: TTicketBatchStatus = input.sortOrder === 1 ? 'ACTIVE' : 'SCHEDULED';

    return new TicketBatch(
      {
        sectorId: input.sectorId,
        name,
        sortOrder: input.sortOrder,
        price,
        capacity: input.capacity,
        reservedCount: 0,
        soldCount: 0,
        status,
        startsAt,
        endsAt,
      },
      id,
    );
  }

  public static reconstitute(props: ITicketBatchProps, id: string): TicketBatch {
    return new TicketBatch(props, id);
  }

  public get sectorId(): string {
    return this.props.sectorId;
  }

  public get name(): string {
    return this.props.name;
  }

  public get sortOrder(): number {
    return this.props.sortOrder;
  }

  public get price(): Money {
    return this.props.price;
  }

  public get capacity(): number {
    return this.props.capacity;
  }

  public get reservedCount(): number {
    return this.props.reservedCount;
  }

  public get soldCount(): number {
    return this.props.soldCount;
  }

  public get status(): TTicketBatchStatus {
    return this.props.status;
  }

  public get startsAt(): Date | null {
    return this.props.startsAt;
  }

  public get endsAt(): Date | null {
    return this.props.endsAt;
  }

  public remainingCapacity(): number {
    return Math.max(0, this.props.capacity - this.props.reservedCount - this.props.soldCount);
  }

  public isWithinWindow(now: Date): boolean {
    if (this.props.startsAt && now.getTime() < this.props.startsAt.getTime()) {
      return false;
    }
    if (this.props.endsAt && now.getTime() > this.props.endsAt.getTime()) {
      return false;
    }
    return true;
  }

  public reserve(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new InvalidBatchConfigError('A quantidade reservada deve ser um inteiro >= 1.');
    }
    if (this.remainingCapacity() < quantity) {
      throw new InvalidBatchConfigError('Capacidade insuficiente no lote.');
    }
    this.props.reservedCount += quantity;
  }

  public releaseReservation(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new InvalidBatchConfigError('A quantidade liberada deve ser um inteiro >= 1.');
    }
    this.props.reservedCount = Math.max(0, this.props.reservedCount - quantity);
  }

  public confirmSale(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new InvalidBatchConfigError('A quantidade vendida deve ser um inteiro >= 1.');
    }
    if (this.props.reservedCount < quantity) {
      throw new InvalidBatchConfigError('Quantidade reservada insuficiente para confirmar venda.');
    }
    this.props.reservedCount -= quantity;
    this.props.soldCount += quantity;
    if (this.props.soldCount >= this.props.capacity) {
      this.props.status = 'SOLD_OUT';
    }
  }

  public refundSale(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new InvalidBatchConfigError('A quantidade estornada deve ser um inteiro >= 1.');
    }
    this.props.soldCount = Math.max(0, this.props.soldCount - quantity);
    if (this.props.status === 'SOLD_OUT' && this.props.soldCount < this.props.capacity) {
      this.props.status = 'ACTIVE';
    }
  }

  public activate(): void {
    this.props.status = 'ACTIVE';
  }

  public schedule(): void {
    this.props.status = 'SCHEDULED';
  }

  public close(): void {
    this.props.status = 'CLOSED';
  }

  public markSoldOut(): void {
    this.props.status = 'SOLD_OUT';
  }

  public update(input: IUpdateTicketBatchProps): void {
    const nextName = input.name !== undefined ? validateBatchName(input.name) : this.props.name;
    const nextSortOrder = input.sortOrder ?? this.props.sortOrder;
    const nextCapacity = input.capacity ?? this.props.capacity;
    const nextPrice =
      input.priceCents !== undefined ? Money.fromCents(input.priceCents) : this.props.price;
    const nextStartsAt = input.startsAt !== undefined ? input.startsAt : this.props.startsAt;
    const nextEndsAt = input.endsAt !== undefined ? input.endsAt : this.props.endsAt;

    if (!Number.isInteger(nextSortOrder) || nextSortOrder < 1) {
      throw new InvalidBatchConfigError('A ordem do lote deve ser um inteiro >= 1.');
    }
    if (!Number.isInteger(nextCapacity) || nextCapacity < 1) {
      throw new InvalidBatchConfigError('A capacidade do lote deve ser um inteiro >= 1.');
    }
    if (nextCapacity < this.props.reservedCount + this.props.soldCount) {
      throw new InvalidBatchConfigError(
        'A capacidade do lote não pode ser menor que os ingressos já reservados ou vendidos.',
      );
    }

    validateBatchWindow(nextStartsAt, nextEndsAt);

    this.props.name = nextName;
    this.props.sortOrder = nextSortOrder;
    this.props.capacity = nextCapacity;
    this.props.price = nextPrice;
    this.props.startsAt = nextStartsAt;
    this.props.endsAt = nextEndsAt;
  }
}
