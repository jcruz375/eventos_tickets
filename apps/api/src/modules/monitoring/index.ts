import type {
  IEventLiveMetrics,
  ILiveMetricsStore,
} from '@/modules/monitoring/application/ports/ILiveMetricsStore.js';
import { RedisLiveMetricsStore } from '@/modules/monitoring/infrastructure/cache/RedisLiveMetricsStore.js';
import { env } from '@/shared/config/env.js';
import { createRedisClient } from '@/shared/infrastructure/cache/redis.js';

export interface IMonitoringFacade {
  getEventLiveMetrics(eventId: string): Promise<IEventLiveMetrics>;
}

export interface IMonitoringModule {
  facade: IMonitoringFacade;
  liveMetricsStore: ILiveMetricsStore;
  dispose(): Promise<void>;
}

export function createMonitoringModuleWithDeps(
  liveMetricsStore: ILiveMetricsStore,
  dispose: () => Promise<void> = async () => undefined,
): IMonitoringModule {
  return {
    facade: {
      getEventLiveMetrics: (eventId) => liveMetricsStore.getMetrics(eventId),
    },
    liveMetricsStore,
    dispose,
  };
}

export function createMonitoringModule(): IMonitoringModule {
  const redis = createRedisClient(env.REDIS_URL);
  const store = new RedisLiveMetricsStore(redis);
  return createMonitoringModuleWithDeps(store, async () => {
    await redis.quit();
  });
}
