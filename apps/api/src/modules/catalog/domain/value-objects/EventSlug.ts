import {
  MAX_EVENT_SLUG_LENGTH,
  MIN_EVENT_SLUG_LENGTH,
} from '@/modules/catalog/domain/constants.js';
import { InvalidEventSlugError } from '@/modules/catalog/domain/errors/InvalidEventSlugError.js';
import { ValueObject } from '@/shared/domain/ValueObject.js';

interface IEventSlugProps {
  value: string;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function normalizeSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export class EventSlug extends ValueObject<IEventSlugProps> {
  private constructor(props: IEventSlugProps) {
    super(props);
  }

  public static create(raw: string): EventSlug {
    const normalized = normalizeSlug(raw);
    if (
      normalized.length < MIN_EVENT_SLUG_LENGTH ||
      normalized.length > MAX_EVENT_SLUG_LENGTH ||
      !SLUG_PATTERN.test(normalized)
    ) {
      throw new InvalidEventSlugError(raw);
    }
    return new EventSlug({ value: normalized });
  }

  public static reconstitute(value: string): EventSlug {
    return new EventSlug({ value });
  }

  public get value(): string {
    return this.props.value;
  }
}
