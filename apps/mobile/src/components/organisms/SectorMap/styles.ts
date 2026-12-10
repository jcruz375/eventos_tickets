import { StyleSheet } from 'react-native';
import { tokens } from '@eventos/design-tokens';

export const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  stage: {
    backgroundColor: tokens.colors.textPrimary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  stageText: {
    color: tokens.colors.surfaceCard,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
  sectorsGrid: {
    gap: 8,
  },
  sectorBox: {
    backgroundColor: tokens.colors.surfaceCard,
    borderWidth: 1,
    borderColor: tokens.colors.borderSubtle,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectorBoxSelected: {
    borderColor: tokens.colors.brandPrimary,
    borderWidth: 2,
  },
  sectorName: {
    fontSize: 15,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  sectorMeta: {
    fontSize: 12,
    color: tokens.colors.textSecondary,
  },
  sectorPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: tokens.colors.brandPrimary,
  },
  seatsSection: {
    gap: 8,
    paddingTop: 4,
  },
  seatsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: tokens.colors.textPrimary,
  },
  seatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  seatButton: {
    minWidth: 44,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: tokens.colors.borderSubtle,
    backgroundColor: tokens.colors.surfaceCard,
    alignItems: 'center',
  },
  seatButtonSelected: {
    backgroundColor: tokens.colors.brandPrimary,
    borderColor: tokens.colors.brandPrimary,
  },
  seatButtonDisabled: {
    backgroundColor: tokens.colors.surfaceMuted,
    opacity: 0.5,
  },
  seatText: {
    fontSize: 12,
    fontWeight: '600',
    color: tokens.colors.textPrimary,
  },
  seatTextSelected: {
    color: tokens.colors.surfaceCard,
  },
});
