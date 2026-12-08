import { InvalidMoneyError } from '@/modules/catalog/domain/errors/InvalidMoneyError.js';
import { ValueObject } from '@/shared/domain/ValueObject.js';

interface IMoneyProps {
  cents: number;
}

export class Money extends ValueObject<IMoneyProps> {
  private constructor(props: IMoneyProps) {
    super(props);
  }

  public static fromCents(cents: number): Money {
    if (!Number.isInteger(cents) || cents < 0) {
      throw new InvalidMoneyError('O valor monetário deve ser um inteiro em centavos >= 0.');
    }
    return new Money({ cents });
  }

  public static zero(): Money {
    return new Money({ cents: 0 });
  }

  public get cents(): number {
    return this.props.cents;
  }

  public add(other: Money): Money {
    return new Money({ cents: this.props.cents + other.cents });
  }

  public halfPrice(): Money {
    return new Money({ cents: Math.floor(this.props.cents / 2) });
  }

  public formatBrl(): string {
    const reais = (this.props.cents / 100).toFixed(2).replace('.', ',');
    return `R$ ${reais}`;
  }
}
