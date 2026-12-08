export type TBaseAlertVariant = 'info' | 'danger' | 'success';

export interface IBaseAlertProps {
  message: string;
  title?: string;
  variant?: TBaseAlertVariant;
}
