import { tokens } from '@eventos/design-tokens';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 12,
    backgroundColor: tokens.colors.surfaceBackground,
  },
  cameraBox: {
    height: 280,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#111827',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackText: {
    color: '#ffffff',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  manualBox: {
    gap: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: tokens.colors.surfaceCard,
  },
  input: {
    borderWidth: 1,
    borderColor: tokens.colors.borderDefault,
    borderRadius: 8,
    padding: 10,
    color: tokens.colors.textPrimary,
  },
});
