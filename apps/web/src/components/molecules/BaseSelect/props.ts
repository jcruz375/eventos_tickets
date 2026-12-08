export interface ISelectOption {
  value: string;
  label: string;
}

export interface IBaseSelectProps {
  value: string;
  options: readonly ISelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  isDisabled?: boolean;
  onValueChange: (value: string) => void;
}
