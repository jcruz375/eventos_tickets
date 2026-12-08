import { describe, expect, it } from 'vitest';
import { InvalidEmailError } from '@/modules/identity/domain/errors/InvalidEmailError.js';
import { Email } from '@/modules/identity/domain/value-objects/Email.js';

describe('Email', () => {
  it('trims and lowercases', () => {
    expect(Email.create('  Joao@Example.COM ').value).toBe('joao@example.com');
  });

  it.each(['', 'abc', 'a@b', '@x.com', 'a b@x.com'])('rejects %j', (raw) => {
    expect(() => Email.create(raw)).toThrow(InvalidEmailError);
  });

  it('compares by value', () => {
    expect(Email.create('a@b.co').equals(Email.create('A@B.co'))).toBe(true);
  });
});
