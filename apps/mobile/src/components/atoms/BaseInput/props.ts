export interface IBaseInputProps {
  label: string;
  value: string;
  placeholder?: string;
  error?: string;
  isSecure?: boolean;
  isDisabled?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  testID?: string;
  onChangeText: (text: string) => void;
}
