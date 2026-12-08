import { randomUUID } from 'node:crypto';
import {
  DEFAULT_MAP_HEIGHT,
  DEFAULT_MAP_WIDTH,
  DEFAULT_MAX_CONCURRENT_BUYERS,
  DEFAULT_MAX_TICKETS_PER_CPF,
  DEFAULT_RESERVATION_TTL_SECONDS,
  DEFAULT_TRANSFER_CUTOFF_HOURS,
  MAX_EVENT_TITLE_LENGTH,
  MAX_RESERVATION_TTL_SECONDS,
  MAX_TICKETS_PER_CPF_LIMIT,
  MIN_CONCURRENT_BUYERS,
  MIN_EVENT_TITLE_LENGTH,
  MIN_RESERVATION_TTL_SECONDS,
  MIN_TICKETS_PER_CPF,
  MIN_TRANSFER_CUTOFF_HOURS,
  type TEventStatus,
} from '@/modules/catalog/domain/constants.js';
import { EventCannotBePublishedError } from '@/modules/catalog/domain/errors/EventCannotBePublishedError.js';
import { InvalidEventConfigError } from '@/modules/catalog/domain/errors/InvalidEventConfigError.js';
import type { IMapLayout } from '@/modules/catalog/domain/types.js';
import { EventSlug } from '@/modules/catalog/domain/value-objects/EventSlug.js';
import { Entity } from '@/shared/domain/Entity.js';

export interface IEventProps {
  organizerId: string;
  title: string;
  slug: EventSlug;
  description: string | null;
  venueName: string;
  status: TEventStatus;
  coverImageKey: string | null;
  mapLayout: IMapLayout;
  salesOpenAt: Date;
  startsAt: Date;
  maxTicketsPerCpf: number;
  transferCutoffHours: number;
  reservationTtlSeconds: number;
  maxConcurrentBuyers: number;
  createdAt: Date;
}

export interface ICreateEventProps {
  organizerId: string;
  title: string;
  slug?: string;
  description?: string | null;
  venueName: string;
  coverImageKey?: string | null;
  mapLayout?: IMapLayout | null;
  salesOpenAt: Date;
  startsAt: Date;
  maxTicketsPerCpf?: number;
  transferCutoffHours?: number;
  reservationTtlSeconds?: number;
  maxConcurrentBuyers?: number;
}

export interface IUpdateEventProps {
  title?: string;
  slug?: string;
  description?: string | null;
  venueName?: string;
  coverImageKey?: string | null;
  mapLayout?: IMapLayout;
  salesOpenAt?: Date;
  startsAt?: Date;
  maxTicketsPerCpf?: number;
  transferCutoffHours?: number;
  reservationTtlSeconds?: number;
  maxConcurrentBuyers?: number;
}

const DEFAULT_MAP_LAYOUT: IMapLayout = {
  width: DEFAULT_MAP_WIDTH,
  height: DEFAULT_MAP_HEIGHT,
  stageLabel: 'PALCO',
  stageRect: { x: 200, y: 20, width: 400, height: 60 },
};

function validateTitle(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length < MIN_EVENT_TITLE_LENGTH || trimmed.length > MAX_EVENT_TITLE_LENGTH) {
    throw new InvalidEventConfigError(
      `Título do evento deve ter entre ${MIN_EVENT_TITLE_LENGTH} e ${MAX_EVENT_TITLE_LENGTH} caracteres.`,
    );
  }
  return trimmed;
}

function validateVenueName(venueName: string): string {
  const trimmed = venueName.trim();
  if (trimmed.length < 2) {
    throw new InvalidEventConfigError('Nome do local deve ter ao menos 2 caracteres.');
  }
  return trimmed;
}

function validateEventDates(salesOpenAt: Date, startsAt: Date): void {
  if (Number.isNaN(salesOpenAt.getTime()) || Number.isNaN(startsAt.getTime())) {
    throw new InvalidEventConfigError('Datas de abertura de vendas e início inválidas.');
  }
  if (startsAt.getTime() < salesOpenAt.getTime()) {
    throw new InvalidEventConfigError(
      'A data de início do evento deve ser igual ou posterior à abertura das vendas.',
    );
  }
}

function validateRules(params: {
  maxTicketsPerCpf: number;
  transferCutoffHours: number;
  reservationTtlSeconds: number;
  maxConcurrentBuyers: number;
}): void {
  if (
    !Number.isInteger(params.maxTicketsPerCpf) ||
    params.maxTicketsPerCpf < MIN_TICKETS_PER_CPF ||
    params.maxTicketsPerCpf > MAX_TICKETS_PER_CPF_LIMIT
  ) {
    throw new InvalidEventConfigError(
      `Limite por CPF deve ser um inteiro entre ${MIN_TICKETS_PER_CPF} e ${MAX_TICKETS_PER_CPF_LIMIT}.`,
    );
  }

  if (
    !Number.isInteger(params.transferCutoffHours) ||
    params.transferCutoffHours < MIN_TRANSFER_CUTOFF_HOURS
  ) {
    throw new InvalidEventConfigError('Janela de bloqueio de transferência deve ser >= 0 horas.');
  }

  if (
    !Number.isInteger(params.reservationTtlSeconds) ||
    params.reservationTtlSeconds < MIN_RESERVATION_TTL_SECONDS ||
    params.reservationTtlSeconds > MAX_RESERVATION_TTL_SECONDS
  ) {
    throw new InvalidEventConfigError(
      `TTL de reserva deve estar entre ${MIN_RESERVATION_TTL_SECONDS} e ${MAX_RESERVATION_TTL_SECONDS} segundos.`,
    );
  }

  if (
    !Number.isInteger(params.maxConcurrentBuyers) ||
    params.maxConcurrentBuyers < MIN_CONCURRENT_BUYERS
  ) {
    throw new InvalidEventConfigError('Máximo de compradores simultâneos deve ser >= 1.');
  }
}

export class Event extends Entity<IEventProps> {
  private constructor(props: IEventProps, id: string) {
    super(props, id);
  }

  public static create(input: ICreateEventProps, id: string = randomUUID()): Event {
    const title = validateTitle(input.title);
    const venueName = validateVenueName(input.venueName);
    const slug = EventSlug.create(input.slug ?? title);
    validateEventDates(input.salesOpenAt, input.startsAt);

    const maxTicketsPerCpf = input.maxTicketsPerCpf ?? DEFAULT_MAX_TICKETS_PER_CPF;
    const transferCutoffHours = input.transferCutoffHours ?? DEFAULT_TRANSFER_CUTOFF_HOURS;
    const reservationTtlSeconds = input.reservationTtlSeconds ?? DEFAULT_RESERVATION_TTL_SECONDS;
    const maxConcurrentBuyers = input.maxConcurrentBuyers ?? DEFAULT_MAX_CONCURRENT_BUYERS;

    validateRules({
      maxTicketsPerCpf,
      transferCutoffHours,
      reservationTtlSeconds,
      maxConcurrentBuyers,
    });

    return new Event(
      {
        organizerId: input.organizerId,
        title,
        slug,
        description: input.description?.trim() ? input.description.trim() : null,
        venueName,
        status: 'DRAFT',
        coverImageKey: input.coverImageKey ?? null,
        mapLayout: input.mapLayout ?? DEFAULT_MAP_LAYOUT,
        salesOpenAt: input.salesOpenAt,
        startsAt: input.startsAt,
        maxTicketsPerCpf,
        transferCutoffHours,
        reservationTtlSeconds,
        maxConcurrentBuyers,
        createdAt: new Date(),
      },
      id,
    );
  }

  public static reconstitute(props: IEventProps, id: string): Event {
    return new Event(props, id);
  }

  public get organizerId(): string {
    return this.props.organizerId;
  }

  public get title(): string {
    return this.props.title;
  }

  public get slug(): EventSlug {
    return this.props.slug;
  }

  public get description(): string | null {
    return this.props.description;
  }

  public get venueName(): string {
    return this.props.venueName;
  }

  public get status(): TEventStatus {
    return this.props.status;
  }

  public get coverImageKey(): string | null {
    return this.props.coverImageKey;
  }

  public get mapLayout(): IMapLayout {
    return this.props.mapLayout;
  }

  public get salesOpenAt(): Date {
    return this.props.salesOpenAt;
  }

  public get startsAt(): Date {
    return this.props.startsAt;
  }

  public get maxTicketsPerCpf(): number {
    return this.props.maxTicketsPerCpf;
  }

  public get transferCutoffHours(): number {
    return this.props.transferCutoffHours;
  }

  public get reservationTtlSeconds(): number {
    return this.props.reservationTtlSeconds;
  }

  public get maxConcurrentBuyers(): number {
    return this.props.maxConcurrentBuyers;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }

  public isOwnedBy(userId: string): boolean {
    return this.props.organizerId === userId;
  }

  public isPublic(): boolean {
    return (
      this.props.status === 'PUBLISHED' ||
      this.props.status === 'SALES_OPEN' ||
      this.props.status === 'SOLD_OUT'
    );
  }

  public update(input: IUpdateEventProps): void {
    const nextTitle = input.title !== undefined ? validateTitle(input.title) : this.props.title;
    const nextVenueName =
      input.venueName !== undefined ? validateVenueName(input.venueName) : this.props.venueName;
    const nextSlug = input.slug !== undefined ? EventSlug.create(input.slug) : this.props.slug;
    const nextSalesOpenAt = input.salesOpenAt ?? this.props.salesOpenAt;
    const nextStartsAt = input.startsAt ?? this.props.startsAt;

    validateEventDates(nextSalesOpenAt, nextStartsAt);

    const nextRules = {
      maxTicketsPerCpf: input.maxTicketsPerCpf ?? this.props.maxTicketsPerCpf,
      transferCutoffHours: input.transferCutoffHours ?? this.props.transferCutoffHours,
      reservationTtlSeconds: input.reservationTtlSeconds ?? this.props.reservationTtlSeconds,
      maxConcurrentBuyers: input.maxConcurrentBuyers ?? this.props.maxConcurrentBuyers,
    };
    validateRules(nextRules);

    this.props.title = nextTitle;
    this.props.venueName = nextVenueName;
    this.props.slug = nextSlug;
    this.props.salesOpenAt = nextSalesOpenAt;
    this.props.startsAt = nextStartsAt;
    this.props.maxTicketsPerCpf = nextRules.maxTicketsPerCpf;
    this.props.transferCutoffHours = nextRules.transferCutoffHours;
    this.props.reservationTtlSeconds = nextRules.reservationTtlSeconds;
    this.props.maxConcurrentBuyers = nextRules.maxConcurrentBuyers;

    if (input.description !== undefined) {
      this.props.description = input.description?.trim() ? input.description.trim() : null;
    }
    if (input.coverImageKey !== undefined) {
      this.props.coverImageKey = input.coverImageKey;
    }
    if (input.mapLayout !== undefined) {
      this.props.mapLayout = input.mapLayout;
    }
  }

  public setCoverImage(key: string): void {
    this.props.coverImageKey = key;
  }

  public setMapLayout(layout: IMapLayout): void {
    this.props.mapLayout = layout;
  }

  public publish(): void {
    if (this.props.status !== 'DRAFT') {
      throw new EventCannotBePublishedError('Apenas eventos em rascunho podem ser publicados.', {
        status: this.props.status,
      });
    }
    this.props.status = 'PUBLISHED';
  }
}
