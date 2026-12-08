import { describe, expect, it } from 'vitest';
import { Entity } from '@/shared/domain/Entity.js';

interface IDummyProps {
  name: string;
}

class DummyEntity extends Entity<IDummyProps> {
  public constructor(props: IDummyProps, id: string) {
    super(props, id);
  }

  public rename(): void {
    this.addDomainEvent({
      eventType: 'dummy.renamed',
      aggregateType: 'Dummy',
      aggregateId: this.id,
      occurredAt: new Date(),
      payload: {},
    });
  }
}

describe('Entity', () => {
  it('compares by id', () => {
    expect(new DummyEntity({ name: 'a' }, '1').equals(new DummyEntity({ name: 'b' }, '1'))).toBe(
      true,
    );
    expect(new DummyEntity({ name: 'a' }, '1').equals(new DummyEntity({ name: 'a' }, '2'))).toBe(
      false,
    );
    expect(new DummyEntity({ name: 'a' }, '1').equals(undefined)).toBe(false);
  });

  it('pulls domain events once', () => {
    const entity = new DummyEntity({ name: 'a' }, '1');
    entity.rename();
    expect(entity.pullDomainEvents()).toHaveLength(1);
    expect(entity.pullDomainEvents()).toHaveLength(0);
  });
});
