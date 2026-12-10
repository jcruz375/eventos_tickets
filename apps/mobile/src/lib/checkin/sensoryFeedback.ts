import type { TLocalScanColor } from '@/lib/checkin/localScannerValidator';

interface IHapticsModule {
  notificationAsync(type: string): Promise<void>;
  NotificationFeedbackType: {
    Success: string;
    Warning: string;
    Error: string;
  };
}

export async function triggerScanSensoryFeedback(color: TLocalScanColor): Promise<void> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const haptics = require('expo-haptics') as IHapticsModule;
    if (haptics && typeof haptics.notificationAsync === 'function') {
      const feedbackType =
        color === 'GREEN'
          ? haptics.NotificationFeedbackType.Success
          : color === 'YELLOW'
            ? haptics.NotificationFeedbackType.Warning
            : haptics.NotificationFeedbackType.Error;
      await haptics.notificationAsync(feedbackType);
    }
  } catch {
    // expo-haptics not installed or unavailable in test environment.
  }
}
