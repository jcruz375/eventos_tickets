import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MAX_CONCURRENT_BUYERS,
  DEFAULT_MAX_TICKETS_PER_CPF,
  DEFAULT_RESERVATION_TTL_SECONDS,
  DEFAULT_TRANSFER_CUTOFF_HOURS,
} from '@/modules/catalog/domain/constants.js';
import { EventCannotBePublishedError } from '@/modules/catalog/domain/errors/EventCannotBePublishedError.js';
import { InvalidEventConfigError } from '@/modules/catalog/domain/errors/InvalidEventConfigError.js';
import { Event } from './Event.js';

describe('Event Entity', () => {
  const salesOpenAt = new Date('2026-06-01T12:00:00.000Z');
  const startsAt = new Date('2026-07-01T20:00:00.000Z');

  it('creates a draft event with default configuration rules', () => {
    const event = Event.create({
      organizerId: 'org-1',
      title: 'Rock na Arena',
      venueName: 'Arena Central',
      salesOpenAt,
      startsAt,
    });

    expect(event.status).toBe('DRAFT');
    expect(event.slug.value).toBe('rock-na-arena');
    expect(event.maxTicketsPerCpf).toBe(DEFAULT_MAX_TICKETS_PER_CPF);
    expect(event.transferCutoffHours).toBe(DEFAULT_TRANSFER_CUTOFF_HOURS);
    expect(event.reservationTtlSeconds).toBe(DEFAULT_RESERVATION_TTL_SECONDS);
    expect(event.maxConcurrentBuyers).toBe(DEFAULT_MAX_CONCURRENT_BUYERS);
    expect(event.isOwnedBy('org-1')).toBe(true);
    expect(event.isPublic()).toBe(false);
  });

  it('rejects startsAt earlier than salesOpenAt or invalid limits', () => {
    expect(() =>
      Event.create({
        organizerId: 'org-1',
        title: 'Show Teste',
        venueName: 'Teatro',
        salesOpenAt: startsAt,
        startsAt: salesOpenAt,
      }),
    ).toThrow(InvalidEventConfigError);

    expect(() =>
      Event.create({
        organizerId: 'org-1',
        title: 'Show Teste',
        venueName: 'Teatro',
        salesOpenAt,
        startsAt,
        maxTicketsPerCpf: 25,
      }),
    ).toThrow(InvalidEventConfigError);
  });

  it('publishes a draft event and rejects publishing twice', () => {
    const event = Event.create({
      organizerId: 'org-1',
      title: 'Festival Indie',
      venueName: 'Parque',
      salesOpenAt,
      startsAt,
    });

    event.publish();
    expect(event.status).toBe('PUBLISHED');
    expect(event.isPublic()).toBe(true);
    expect(() => event.publish()).toThrow(EventCannotBePublishedError);
  });
});
