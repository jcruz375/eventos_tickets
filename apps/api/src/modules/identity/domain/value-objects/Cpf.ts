import { CPF_LENGTH } from '@/modules/identity/domain/constants.js';
import { InvalidCpfError } from '@/modules/identity/domain/errors/InvalidCpfError.js';
import { ValueObject } from '@/shared/domain/ValueObject.js';

const FIRST_WEIGHT = 10;
const SECOND_WEIGHT = 11;
const MODULUS = 11;
const MIN_REMAINDER_FOR_DIGIT = 2;

interface ICpfProps {
  digits: string;
}

function calculateCheckDigit(base: string, startWeight: number): number {
  let sum = 0;
  for (let index = 0; index < base.length; index += 1) {
    sum += Number(base.charAt(index)) * (startWeight - index);
  }
  const remainder = sum % MODULUS;
  return remainder < MIN_REMAINDER_FOR_DIGIT ? 0 : MODULUS - remainder;
}

export class Cpf extends ValueObject<ICpfProps> {
  private constructor(props: ICpfProps) {
    super(props);
  }

  public static create(raw: string): Cpf {
    const digits = raw.replace(/\D/g, '');
    if (digits.length !== CPF_LENGTH || /^(\d)\1+$/.test(digits)) {
      throw new InvalidCpfError();
    }
    const firstDigit = calculateCheckDigit(digits.slice(0, 9), FIRST_WEIGHT);
    const secondDigit = calculateCheckDigit(digits.slice(0, 10), SECOND_WEIGHT);
    if (firstDigit !== Number(digits.charAt(9)) || secondDigit !== Number(digits.charAt(10))) {
      throw new InvalidCpfError();
    }
    return new Cpf({ digits });
  }

  public get digits(): string {
    return this.props.digits;
  }

  public get masked(): string {
    const { digits } = this.props;
    return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
  }

  public toString(): string {
    return this.masked;
  }

  public toJSON(): string {
    return this.masked;
  }
}
