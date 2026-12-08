export type TBaseAlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface IBaseAlertProps {
  message: string;
  title?: string;
  variant?: TBaseAlertVariant;
}
