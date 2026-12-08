import type { ICatalogFacade } from '@/modules/catalog/index.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { ILogger } from '@/shared/application/ILogger.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

export interface IBatchWindowSchedulerOptions {
  intervalMs?: number;
}

export class BatchWindowSchedulerWorker {
  private readonly intervalMs: number;
  private timer: ReturnType<typeof setInterval> | null = null;
  private isTickRunning = false;

  public constructor(
    private readonly catalogFacade: Pick<ICatalogFacade, 'syncBatchWindows'>,
    private readonly logger: ILogger,
    private readonly clock: IClock = new SystemClock(),
    options: IBatchWindowSchedulerOptions = {},
  ) {
    this.intervalMs = options.intervalMs ?? 15_000;
  }

  public async runOnce(): Promise<{ activatedCount: number; closedCount: number }> {
    const result = await this.catalogFacade.syncBatchWindows(this.clock.now());
    if (result.activatedCount > 0 || result.closedCount > 0) {
      this.logger.info(result, 'BatchWindowSchedulerWorker updated batch statuses');
    }
    return result;
  }

  public start(): void {
    if (this.timer) {
      return;
    }
    this.timer = setInterval(() => {
      if (this.isTickRunning) {
        return;
      }
      this.isTickRunning = true;
      void this.runOnce()
        .catch((error: unknown) => {
          this.logger.warn({ err: error }, 'BatchWindowSchedulerWorker tick failed');
        })
        .finally(() => {
          this.isTickRunning = false;
        });
    }, this.intervalMs);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
