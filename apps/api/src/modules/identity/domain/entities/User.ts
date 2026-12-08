import { MIN_NAME_LENGTH, type TUserRole } from '@/modules/identity/domain/constants.js';
import { InvalidNameError } from '@/modules/identity/domain/errors/InvalidNameError.js';
import type { Email } from '@/modules/identity/domain/value-objects/Email.js';
import { Entity } from '@/shared/domain/Entity.js';
import { randomUUID } from 'node:crypto';

export interface IUserProps {
  name: string;
  email: Email;
  cpfEncrypted: string;
  cpfHash: string;
  cpfMasked: string;
  passwordHash: string;
  role: TUserRole;
  createdAt: Date;
}

export interface IUserCreateProps {
  name: string;
  email: Email;
  cpfEncrypted: string;
  cpfHash: string;
  cpfMasked: string;
  passwordHash: string;
  role: TUserRole;
}

export class User extends Entity<IUserProps> {
  private constructor(props: IUserProps, id: string) {
    super(props, id);
  }

  public static create(input: IUserCreateProps, now: Date = new Date()): User {
    const name = input.name.trim();
    if (name.length < MIN_NAME_LENGTH) {
      throw new InvalidNameError();
    }
    const user = new User({ ...input, name, createdAt: now }, randomUUID());
    user.addDomainEvent({
      eventType: 'user.registered',
      aggregateType: 'User',
      aggregateId: user.id,
      occurredAt: now,
      payload: { userId: user.id, role: input.role },
    });
    return user;
  }

  public static reconstitute(props: IUserProps, id: string): User {
    return new User(props, id);
  }

  public get name(): string {
    return this.props.name;
  }

  public get email(): Email {
    return this.props.email;
  }

  public get cpfEncrypted(): string {
    return this.props.cpfEncrypted;
  }

  public get cpfHash(): string {
    return this.props.cpfHash;
  }

  public get cpfMasked(): string {
    return this.props.cpfMasked;
  }

  public get passwordHash(): string {
    return this.props.passwordHash;
  }

  public get role(): TUserRole {
    return this.props.role;
  }

  public get createdAt(): Date {
    return this.props.createdAt;
  }
}
