import { describe, expect, it } from 'vitest';
import {
  getChaosConfig,
  resetChaosConfig,
  updateChaosConfig,
} from '@/shared/infrastructure/chaos/chaosStore.js';

describe('chaosStore', () => {
  it('updates and resets chaos toggles safely', () => {
    resetChaosConfig();
    const updated = updateChaosConfig({
      latencyMs: 14000,
      failureRate: 0.2,
      duplicateWebhookCount: 3,
      pauseQueueWorker: true,
    });

    expect(updated.latencyMs).toBe(14000);
    expect(updated.failureRate).toBe(0.2);
    expect(updated.duplicateWebhookCount).toBe(3);
    expect(updated.pauseQueueWorker).toBe(true);

    const reset = resetChaosConfig();
    expect(reset).toEqual({
      latencyMs: 0,
      failureRate: 0,
      duplicateWebhookCount: 1,
      pauseQueueWorker: false,
    });
    expect(getChaosConfig()).toEqual(reset);
  });
});
