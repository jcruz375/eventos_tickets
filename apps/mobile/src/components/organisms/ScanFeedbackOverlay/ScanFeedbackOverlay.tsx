import type { ReactElement } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { IScanFeedbackOverlayProps } from './props';
import { styles } from './styles';

export function ScanFeedbackOverlay({
  feedback,
  onDismiss,
}: IScanFeedbackOverlayProps): ReactElement | null {
  if (!feedback) {
    return null;
  }

  const bgStyle =
    feedback.color === 'GREEN'
      ? styles.greenBg
      : feedback.color === 'YELLOW'
        ? styles.yellowBg
        : styles.redBg;

  const heading =
    feedback.color === 'GREEN'
      ? 'LIBERADO'
      : feedback.color === 'YELLOW'
        ? 'SETOR INCORRETO'
        : 'NEGADO';

  const tierLabel = feedback.pricingTier === 'HALF' ? 'Meia-entrada' : 'Inteira';

  return (
    <View style={[styles.overlay, bgStyle]} testID="scan-feedback-overlay">
      <Text style={styles.title}>{heading}</Text>
      <Text style={styles.message}>{feedback.message}</Text>
      {feedback.ownerName ? <Text style={styles.meta}>Titular: {feedback.ownerName}</Text> : null}
      {feedback.sectorName ? <Text style={styles.meta}>Setor: {feedback.sectorName}</Text> : null}
      {feedback.pricingTier ? <Text style={styles.meta}>Tipo: {tierLabel}</Text> : null}
      <Pressable style={styles.button} onPress={onDismiss}>
        <Text style={styles.buttonText}>Próximo</Text>
      </Pressable>
    </View>
  );
}
