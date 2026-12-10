import { describe, expect, it, vi } from 'vitest';
import { EvaluateFraudSignalsUseCase } from '@/modules/antifraud/application/use-cases/EvaluateFraudSignalsUseCase.js';
import { ReviewFraudSignalUseCase } from '@/modules/antifraud/application/use-cases/ReviewFraudSignalUseCase.js';
import { InMemoryFraudSignalRepository } from '@/modules/antifraud/application/testing/InMemoryFraudSignalRepository.js';

const fixedClock = { now: () => new Date('2026-12-10T15:00:00Z') };

describe('EvaluateFraudSignalsUseCase', () => {
  it('flags order when combined fraud score reaches threshold (>= 70)', async () => {
    const repo = new InMemoryFraudSignalRepository();
    const updateOrderFraudStatus = vi.fn().mockResolvedValue(undefined);
    const clock = fixedClock;

    const useCase = new EvaluateFraudSignalsUseCase(repo, { updateOrderFraudStatus }, clock);

    const result = await useCase.execute({
      orderId: 'order-1',
      userId: 'user-1',
      eventId: 'event-1',
      accountsOnSameIpLast15m: 4, // 40
      paymentFailuresLast10m: 3, // 30
      ticketTransfersLast1h: 0,
      cpfLimitExceededAttemptsLast15m: 0,
    });

    expect(result.totalScore).toBe(70);
    expect(result.shouldFlagOrder).toBe(true);
    expect(result.createdSignalIds).toHaveLength(2);
    expect(updateOrderFraudStatus).toHaveBeenCalledWith('order-1', 'FLAGGED');
  });

  it('allows organizer to dismiss or cancel a flagged signal', async () => {
    const repo = new InMemoryFraudSignalRepository();
    const updateOrderFraudStatus = vi.fn().mockResolvedValue(undefined);
    const clock = fixedClock;

    const evalUseCase = new EvaluateFraudSignalsUseCase(repo, { updateOrderFraudStatus }, clock);
    const { createdSignalIds } = await evalUseCase.execute({
      orderId: 'order-2',
      userId: 'user-2',
      eventId: 'event-1',
      accountsOnSameIpLast15m: 5,
      paymentFailuresLast10m: 4,
      ticketTransfersLast1h: 0,
      cpfLimitExceededAttemptsLast15m: 0,
    });

    const reviewUseCase = new ReviewFraudSignalUseCase(repo, { updateOrderFraudStatus }, clock);
    await reviewUseCase.execute({
      signalId: createdSignalIds[0]!,
      reviewerId: 'org-1',
      decision: 'CANCELLED',
    });

    const updated = await repo.findById(createdSignalIds[0]!);
    expect(updated?.status).toBe('CANCELLED');
    expect(updateOrderFraudStatus).toHaveBeenLastCalledWith('order-2', 'BLOCKED');
  });
});
