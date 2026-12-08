import { describe, expect, it } from 'vitest';
import { InvalidMoneyError } from '@/modules/catalog/domain/errors/InvalidMoneyError.js';
import { Money } from './Money.js';

describe('Money ValueObject', () => {
  it('creates money from integer cents and formats BRL', () => {
    const money = Money.fromCents(15050);
    expect(money.cents).toBe(15050);
    expect(money.formatBrl()).toBe('R$ 150,50');
  });

  it('computes half price rounding down integer cents', () => {
    const money = Money.fromCents(10001);
    expect(money.halfPrice().cents).toBe(5000);
  });

  it('adds two Money instances immutably', () => {
    const sum = Money.fromCents(2000).add(Money.fromCents(550));
    expect(sum.cents).toBe(2550);
    expect(Money.zero().cents).toBe(0);
  });

  it('rejects negative or non-integer cents', () => {
    expect(() => Money.fromCents(-1)).toThrow(InvalidMoneyError);
    expect(() => Money.fromCents(10.5)).toThrow(InvalidMoneyError);
    expect(() => Money.fromCents(Number.NaN)).toThrow(InvalidMoneyError);
  });
});
