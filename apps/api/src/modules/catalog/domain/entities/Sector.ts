import { randomUUID } from 'node:crypto';
import {
  DEFAULT_HALF_PRICE_RATIO,
  MAX_HALF_PRICE_RATIO,
  MAX_SECTOR_NAME_LENGTH,
  MIN_HALF_PRICE_RATIO,
  MIN_SECTOR_NAME_LENGTH,
  type TSectorKind,
} from '@/modules/catalog/domain/constants.js';
import { InvalidSectorConfigError } from '@/modules/catalog/domain/errors/InvalidSectorConfigError.js';
import type { IGridConfig, ISvgShape } from '@/modules/catalog/domain/types.js';
import { Entity } from '@/shared/domain/Entity.js';

export interface ISectorProps {
  eventId: string;
  name: string;
  kind: TSectorKind;
  capacity: number;
  halfPriceRatio: number;
  halfPriceQuota: number;
  halfPriceReservedCount: number;
  halfPriceSoldCount: number;
  svgShape: ISvgShape;
  gridConfig: IGridConfig | null;
}

export interface ICreateSectorProps {
  eventId: string;
  name: string;
  kind: TSectorKind;
  capacity: number;
  halfPriceRatio?: number;
  svgShape: ISvgShape;
}

export interface IUpdateSectorProps {
  name?: string;
  capacity?: number;
  halfPriceRatio?: number;
  svgShape?: ISvgShape;
}

function validateSectorName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length < MIN_SECTOR_NAME_LENGTH || trimmed.length > MAX_SECTOR_NAME_LENGTH) {
    throw new InvalidSectorConfigError(
      `Nome do setor deve ter entre ${MIN_SECTOR_NAME_LENGTH} e ${MAX_SECTOR_NAME_LENGTH} caracteres.`,
    );
  }
  return trimmed;
}

function validateCapacity(capacity: number): void {
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new InvalidSectorConfigError('A capacidade do setor deve ser um inteiro >= 1.');
  }
}

function validateHalfPriceRatio(ratio: number): void {
  if (Number.isNaN(ratio) || ratio < MIN_HALF_PRICE_RATIO || ratio > MAX_HALF_PRICE_RATIO) {
    throw new InvalidSectorConfigError('A proporção de meia-entrada deve estar entre 0 e 1.');
  }
}

export function computeHalfPriceQuota(capacity: number, halfPriceRatio: number): number {
  return Math.floor(capacity * halfPriceRatio);
}

export class Sector extends Entity<ISectorProps> {
  private constructor(props: ISectorProps, id: string) {
    super(props, id);
  }

  public static create(input: ICreateSectorProps, id: string = randomUUID()): Sector {
    const name = validateSectorName(input.name);
    validateCapacity(input.capacity);

    const halfPriceRatio = input.halfPriceRatio ?? DEFAULT_HALF_PRICE_RATIO;
    validateHalfPriceRatio(halfPriceRatio);

    const halfPriceQuota = computeHalfPriceQuota(input.capacity, halfPriceRatio);

    return new Sector(
      {
        eventId: input.eventId,
        name,
        kind: input.kind,
        capacity: input.capacity,
        halfPriceRatio,
        halfPriceQuota,
        halfPriceReservedCount: 0,
        halfPriceSoldCount: 0,
        svgShape: input.svgShape,
        gridConfig: null,
      },
      id,
    );
  }

  public static reconstitute(props: ISectorProps, id: string): Sector {
    return new Sector(props, id);
  }

  public get eventId(): string {
    return this.props.eventId;
  }

  public get name(): string {
    return this.props.name;
  }

  public get kind(): TSectorKind {
    return this.props.kind;
  }

  public get capacity(): number {
    return this.props.capacity;
  }

  public get halfPriceRatio(): number {
    return this.props.halfPriceRatio;
  }

  public get halfPriceQuota(): number {
    return this.props.halfPriceQuota;
  }

  public get halfPriceReservedCount(): number {
    return this.props.halfPriceReservedCount;
  }

  public get halfPriceSoldCount(): number {
    return this.props.halfPriceSoldCount;
  }

  public get svgShape(): ISvgShape {
    return this.props.svgShape;
  }

  public get gridConfig(): IGridConfig | null {
    return this.props.gridConfig;
  }

  public update(input: IUpdateSectorProps): void {
    const nextName = input.name !== undefined ? validateSectorName(input.name) : this.props.name;
    const nextCapacity = input.capacity ?? this.props.capacity;
    const nextRatio = input.halfPriceRatio ?? this.props.halfPriceRatio;

    validateCapacity(nextCapacity);
    validateHalfPriceRatio(nextRatio);

    const nextQuota = computeHalfPriceQuota(nextCapacity, nextRatio);
    const usedHalfPrice = this.props.halfPriceReservedCount + this.props.halfPriceSoldCount;
    if (nextQuota < usedHalfPrice) {
      throw new InvalidSectorConfigError(
        'A nova cota de meia-entrada não pode ser menor que os ingressos já reservados ou vendidos.',
      );
    }

    this.props.name = nextName;
    this.props.capacity = nextCapacity;
    this.props.halfPriceRatio = nextRatio;
    this.props.halfPriceQuota = nextQuota;

    if (input.svgShape !== undefined) {
      this.props.svgShape = input.svgShape;
    }
  }

  public applySeatMatrix(gridConfig: IGridConfig, activeSeatCount: number): void {
    if (this.props.kind !== 'SEATED') {
      throw new InvalidSectorConfigError(
        'Apenas setores do tipo SEATED podem possuir grade de assentos.',
      );
    }
    validateCapacity(activeSeatCount);
    const nextQuota = computeHalfPriceQuota(activeSeatCount, this.props.halfPriceRatio);
    const usedHalfPrice = this.props.halfPriceReservedCount + this.props.halfPriceSoldCount;
    if (nextQuota < usedHalfPrice) {
      throw new InvalidSectorConfigError(
        'A cota de meia-entrada resultante é menor que os ingressos já reservados ou vendidos.',
      );
    }

    this.props.gridConfig = gridConfig;
    this.props.capacity = activeSeatCount;
    this.props.halfPriceQuota = nextQuota;
  }

  public remainingHalfPriceQuota(): number {
    return Math.max(
      0,
      this.props.halfPriceQuota - this.props.halfPriceReservedCount - this.props.halfPriceSoldCount,
    );
  }

  public reserveHalfPrice(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new InvalidSectorConfigError('A quantidade de meia-entrada deve ser um inteiro >= 1.');
    }
    if (this.remainingHalfPriceQuota() < quantity) {
      throw new InvalidSectorConfigError('Cota de meia-entrada insuficiente no setor.');
    }
    this.props.halfPriceReservedCount += quantity;
  }

  public releaseHalfPriceReservation(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new InvalidSectorConfigError('A quantidade liberada de meia-entrada deve ser >= 1.');
    }
    this.props.halfPriceReservedCount = Math.max(0, this.props.halfPriceReservedCount - quantity);
  }

  public confirmHalfPriceSale(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new InvalidSectorConfigError('A quantidade de meia-entrada vendida deve ser >= 1.');
    }
    if (this.props.halfPriceReservedCount < quantity) {
      throw new InvalidSectorConfigError(
        'Reserva de meia-entrada insuficiente para confirmar venda.',
      );
    }
    this.props.halfPriceReservedCount -= quantity;
    this.props.halfPriceSoldCount += quantity;
  }

  public refundHalfPriceSale(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new InvalidSectorConfigError('A quantidade estornada de meia-entrada deve ser >= 1.');
    }
    this.props.halfPriceSoldCount = Math.max(0, this.props.halfPriceSoldCount - quantity);
  }
}
