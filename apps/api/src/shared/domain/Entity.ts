import type { IDomainEvent } from '@/shared/domain/IDomainEvent.js';

export abstract class Entity<TProps> {
  protected readonly _id: string;
  protected readonly props: TProps;
  private readonly _domainEvents: IDomainEvent[] = [];

  protected constructor(props: TProps, id: string) {
    this._id = id;
    this.props = props;
  }

  public get id(): string {
    return this._id;
  }

  public equals(other?: Entity<TProps>): boolean {
    if (!other) {
      return false;
    }
    return this._id === other._id;
  }

  protected addDomainEvent(event: IDomainEvent): void {
    this._domainEvents.push(event);
  }

  public pullDomainEvents(): IDomainEvent[] {
    return this._domainEvents.splice(0, this._domainEvents.length);
  }
}
