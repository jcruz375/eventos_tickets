import type { ICheckinConflictAlertDto } from '@/modules/checkin/application/dtos/types.js';

export interface ICheckinAlertPublisher {
  publishConflictAlert(eventId: string, alert: ICheckinConflictAlertDto): Promise<void>;
}
