import { describe, expect, it, vi } from 'vitest';
import type { ITicketingWaitingRoomPort } from '@/modules/ticketing/application/ports/ITicketingWaitingRoomPort.js';
import { ReserveSeatsUseCase } from '@/modules/ticketing/application/use-cases/ReserveSeatsUseCase.js';
import { QueuePassInvalidError } from '@/modules/waiting-room/domain/errors/QueuePassInvalidError.js';

describe('ReserveSeatsUseCase Queue-Pass anti-bypass', () => {
  it('throws QueuePassInvalidError when queue mode is active and Queue-Pass is missing or invalid', async () => {
    const waitingRoomPort: ITicketingWaitingRoomPort = {
      isQueueModeActive: vi.fn(async () => true),
      validateQueuePass: vi.fn(async ({ eventId, queuePassToken }) => {
        if (queuePassToken !== 'valid-pass') {
          throw new QueuePassInvalidError(eventId);
        }
      }),
    };

    const useCase = new ReserveSeatsUseCase(
      {} as never,
      {} as never,
      {} as never,
      {
        findUserIdentityById: vi.fn(async () => ({
          userId: 'u1',
          cpfHash: 'hash',
          fullName: 'Ana',
          email: 'a@b.com',
        })),
      },
      {} as never,
      {} as never,
      {} as never,
      undefined,
      waitingRoomPort,
    );

    await expect(
      useCase.execute({
        eventId: 'evt-1',
        buyerId: 'u1',
        queuePassToken: null,
        items: [{ sectorId: 'sec-1', pricingTier: 'FULL' }],
      }),
    ).rejects.toBeInstanceOf(QueuePassInvalidError);

    expect(waitingRoomPort.validateQueuePass).toHaveBeenCalledWith({
      eventId: 'evt-1',
      userId: 'u1',
      queuePassToken: null,
    });
  });
});
