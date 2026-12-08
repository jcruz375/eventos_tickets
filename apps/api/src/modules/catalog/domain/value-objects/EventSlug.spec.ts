import { describe, expect, it } from 'vitest';
import { InvalidEventSlugError } from '@/modules/catalog/domain/errors/InvalidEventSlugError.js';
import { EventSlug } from './EventSlug.js';

describe('EventSlug ValueObject', () => {
  it('normalizes accents, spaces and casing into URL-safe slug', () => {
    const slug = EventSlug.create('  Festival de Verão 2026! ');
    expect(slug.value).toBe('festival-de-verao-2026');
  });

  it('rejects slugs shorter than minimum length or empty', () => {
    expect(() => EventSlug.create('ab')).toThrow(InvalidEventSlugError);
    expect(() => EventSlug.create('---')).toThrow(InvalidEventSlugError);
  });
});
