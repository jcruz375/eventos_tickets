import { StyleSheet } from 'react-native';
import { tokens } from '@eventos/design-tokens';

export const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.surfaceCard,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: tokens.colors.borderSubtle,
    alignSelf: 'center',
  },
  grid: {
    flexDirection: 'column',
  },
  row: {
    flexDirection: 'row',
  },
  cellDark: {
    backgroundColor: tokens.colors.textPrimary,
  },
  cellLight: {
    backgroundColor: tokens.colors.surfaceCard,
  },
});
