import { tokens } from '@eventos/design-tokens';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    inset: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 12,
    zIndex: 50,
  },
  greenBg: {
    backgroundColor: tokens.colors.feedbackSuccess,
  },
  yellowBg: {
    backgroundColor: tokens.colors.feedbackWarning,
  },
  redBg: {
    backgroundColor: tokens.colors.feedbackDanger,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
  },
  message: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
  },
  meta: {
    fontSize: 15,
    color: '#ffffff',
    textAlign: 'center',
  },
  button: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
});
