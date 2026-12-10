export interface IStaffCameraScannerProps {
  onQrScanned: (qrPayload: string) => void;
  isPaused?: boolean;
}
