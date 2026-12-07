export type TBaseButtonVariant = 'primary' | 'secondary';

export interface IBaseButtonProps {
  label: string;
  variant?: TBaseButtonVariant;
  isDisabled?: boolean;
  onPress?: () => void;
}
