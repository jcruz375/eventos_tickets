import type { ILocalScanOutput } from '@/lib/checkin/localScannerValidator';

export interface IScanFeedbackOverlayProps {
  feedback: ILocalScanOutput | null;
  onDismiss: () => void;
}
