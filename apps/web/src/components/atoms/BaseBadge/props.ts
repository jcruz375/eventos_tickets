export type TBaseBadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

export interface IBaseBadgeProps {
  label: string;
  variant?: TBaseBadgeVariant;
}
