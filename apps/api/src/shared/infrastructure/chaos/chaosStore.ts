export interface IChaosConfig {
  latencyMs: number;
  failureRate: number;
  duplicateWebhookCount: number;
  pauseQueueWorker: boolean;
}

const DEFAULT_CHAOS_CONFIG: IChaosConfig = {
  latencyMs: 0,
  failureRate: 0,
  duplicateWebhookCount: 1,
  pauseQueueWorker: false,
};

let currentChaosConfig: IChaosConfig = { ...DEFAULT_CHAOS_CONFIG };

export function getChaosConfig(): IChaosConfig {
  return { ...currentChaosConfig };
}

export function updateChaosConfig(patch: Partial<IChaosConfig>): IChaosConfig {
  currentChaosConfig = {
    latencyMs:
      typeof patch.latencyMs === 'number' && patch.latencyMs >= 0
        ? patch.latencyMs
        : currentChaosConfig.latencyMs,
    failureRate:
      typeof patch.failureRate === 'number' && patch.failureRate >= 0 && patch.failureRate <= 1
        ? patch.failureRate
        : currentChaosConfig.failureRate,
    duplicateWebhookCount:
      typeof patch.duplicateWebhookCount === 'number' && patch.duplicateWebhookCount >= 1
        ? Math.floor(patch.duplicateWebhookCount)
        : currentChaosConfig.duplicateWebhookCount,
    pauseQueueWorker:
      typeof patch.pauseQueueWorker === 'boolean'
        ? patch.pauseQueueWorker
        : currentChaosConfig.pauseQueueWorker,
  };
  return getChaosConfig();
}

export function resetChaosConfig(): IChaosConfig {
  currentChaosConfig = { ...DEFAULT_CHAOS_CONFIG };
  return getChaosConfig();
}
