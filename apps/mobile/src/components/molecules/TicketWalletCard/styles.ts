import { StyleSheet } from 'react-native';
import { tokens } from '@eventos/design-tokens';

export const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.surfaceCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: tokens.colors.borderSubtle,
    padding: 16,
    gap: 12,
  },
  header: {
    gap: 4,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
  },
  metaText: {
    fontSize: 14,
    color: tokens.colors.textSecondary,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  badge: {
    backgroundColor: tokens.colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: tokens.colors.textPrimary,
  },
  qrSection: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  totpCode: {
    fontSize: 22,
    fontWeight: '700',
    color: tokens.colors.textPrimary,
    letterSpacing: 3,
  },
  countdownText: {
    fontSize: 12,
    color: tokens.colors.textSecondary,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    backgroundColor: tokens.colors.surfaceMuted,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: tokens.colors.brandPrimary,
  },
  inactiveBox: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: tokens.colors.surfaceMuted,
    alignItems: 'center',
  },
  inactiveText: {
    fontSize: 14,
    fontWeight: '600',
    color: tokens.colors.textSecondary,
  },
});
