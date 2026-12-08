import type { ReleaseExpiredReservationUseCase } from '@/modules/ticketing/application/use-cases/ReleaseExpiredReservationUseCase.js';
import type { IOrderRepository } from '@/modules/ticketing/domain/repositories/IOrderRepository.js';
import type { IClock } from '@/shared/application/IClock.js';
import type { ILogger } from '@/shared/application/ILogger.js';
import type { IUnitOfWork } from '@/shared/application/IUnitOfWork.js';
import { SystemClock } from '@/shared/infrastructure/clock/SystemClock.js';

export interface IReservationSweeperOptions {
  batchSize?: number;
  intervalMs?: number;
}

export class ReservationSweeperWorker {
  private readonly batchSize: number;
  private readonly intervalMs: number;
  private timer: ReturnType<typeof setInterval> | null = null;
  private isTickRunning = false;

  public constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly releaseExpiredReservation: ReleaseExpiredReservationUseCase,
    private readonly unitOfWork: IUnitOfWork,
    private readonly logger: ILogger,
    private readonly clock: IClock = new SystemClock(),
    options: IReservationSweeperOptions = {},
  ) {
    this.batchSize = options.batchSize ?? 50;
    this.intervalMs = options.intervalMs ?? 30_000;
  }

  public async runOnce(): Promise<number> {
    const expiredIds = await this.unitOfWork.run(async (tx) =>
      this.orderRepository.findExpiredReservationIds(this.clock.now(), this.batchSize, tx),
    );

    let releasedCount = 0;
    for (const orderId of expiredIds) {
      try {
        const result = await this.releaseExpiredReservation.execute({ orderId });
        if (result.released) {
          releasedCount += 1;
        }
      } catch (error: unknown) {
        this.logger.warn(
          { err: error, orderId },
          'ReservationSweeperWorker failed to expire order',
        );
      }
    }

    if (releasedCount > 0) {
      this.logger.info({ releasedCount }, 'ReservationSweeperWorker released expired orders');
    }

    return releasedCount;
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
          this.logger.warn({ err: error }, 'ReservationSweeperWorker tick failed');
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
