export type TBaseInputType = 'text' | 'email' | 'password' | 'number' | 'datetime-local';

export interface IBaseInputProps {
  id: string;
  name: string;
  value: string;
  type?: TBaseInputType;
  placeholder?: string;
  autoComplete?: string;
  hasError?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  ariaDescribedBy?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}
