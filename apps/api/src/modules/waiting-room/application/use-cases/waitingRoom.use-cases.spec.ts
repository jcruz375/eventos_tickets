import { describe, expect, it } from 'vitest';
import { GetQueueStatusUseCase } from '@/modules/waiting-room/application/use-cases/GetQueueStatusUseCase.js';
import { JoinWaitingRoomUseCase } from '@/modules/waiting-room/application/use-cases/JoinWaitingRoomUseCase.js';
import { PublishQueueAnnouncementUseCase } from '@/modules/waiting-room/application/use-cases/PublishQueueAnnouncementUseCase.js';
import { ValidateQueuePassUseCase } from '@/modules/waiting-room/application/use-cases/ValidateQueuePassUseCase.js';
import { QUEUE_PHASE } from '@/modules/waiting-room/domain/constants.js';
import { QueuePassInvalidError } from '@/modules/waiting-room/domain/errors/QueuePassInvalidError.js';
import { InMemoryWaitingRoomStore } from '@/modules/waiting-room/infrastructure/cache/InMemoryWaitingRoomStore.js';
import { InMemoryQueueAnnouncementRepository } from '@/modules/waiting-room/infrastructure/persistence/InMemoryQueueAnnouncementRepository.js';
import type { IClock } from '@/shared/application/IClock.js';

function createFakeClock(initialIso = '2026-12-08T20:00:00.000Z'): IClock {
  return {
    now: () => new Date(initialIso),
  };
}

describe('waiting-room use cases', () => {
  it('joins waiting room before queue opens and returns WAITING_ROOM phase', async () => {
    const store = new InMemoryWaitingRoomStore();
    const repo = new InMemoryQueueAnnouncementRepository();
    const getStatus = new GetQueueStatusUseCase(store, repo);
    const join = new JoinWaitingRoomUseCase(store, getStatus, createFakeClock());

    const result = await join.execute({ eventId: 'evt-1', userId: 'user-1' });

    expect(result.phase).toBe(QUEUE_PHASE.WAITING_ROOM);
    expect(result.position).toBeNull();
    expect(result.queuePassToken).toBeNull();
  });

  it('places latecomer at the end of the queue when queue is already opened', async () => {
    const store = new InMemoryWaitingRoomStore();
    const repo = new InMemoryQueueAnnouncementRepository();
    const getStatus = new GetQueueStatusUseCase(store, repo);
    const join = new JoinWaitingRoomUseCase(store, getStatus, createFakeClock());

    await store.enqueueBatch('evt-1', [
      { userId: 'user-a', score: 1 },
      { userId: 'user-b', score: 2 },
    ]);
    await store.markQueueOpened('evt-1', 2);

    const result = await join.execute({ eventId: 'evt-1', userId: 'user-late' });

    expect(result.phase).toBe(QUEUE_PHASE.IN_QUEUE);
    expect(result.position).toBe(3);
    expect(result.totalInQueue).toBe(3);
  });

  it('validates queue pass and throws QueuePassInvalidError when missing or mismatched', async () => {
    const store = new InMemoryWaitingRoomStore();
    const validate = new ValidateQueuePassUseCase(store);

    await store.issueQueuePass('evt-1', 'user-1', 'valid-token', 900);

    await expect(
      validate.execute({ eventId: 'evt-1', userId: 'user-1', queuePassToken: 'valid-token' }),
    ).resolves.toBeUndefined();

    await expect(
      validate.execute({ eventId: 'evt-1', userId: 'user-1', queuePassToken: 'wrong-token' }),
    ).rejects.toBeInstanceOf(QueuePassInvalidError);

    await expect(
      validate.execute({ eventId: 'evt-1', userId: 'user-1', queuePassToken: null }),
    ).rejects.toBeInstanceOf(QueuePassInvalidError);
  });

  it('publishes and lists organizer announcements', async () => {
    const repo = new InMemoryQueueAnnouncementRepository();
    const publish = new PublishQueueAnnouncementUseCase(repo, createFakeClock());

    const created = await publish.execute({
      eventId: 'evt-1',
      authorId: 'org-1',
      message: 'Abertura em 2 minutos!',
    });

    expect(created.message).toBe('Abertura em 2 minutos!');
    const list = await repo.findByEventId('evt-1');
    expect(list).toHaveLength(1);
    expect(list[0]?.message).toBe('Abertura em 2 minutos!');
  });
});
