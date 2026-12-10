import type { ReactElement } from 'react';
import { Text, View } from 'react-native';
import type { IConflictAlertsPanelProps } from './props';
import { styles } from './styles';

export function ConflictAlertsPanel({ conflicts }: IConflictAlertsPanelProps): ReactElement {
  if (conflicts.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>Nenhum conflito offline detectado.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {conflicts.map((conflict) => (
        <View key={conflict.id} style={styles.card}>
          <Text style={styles.title}>
            CONFLICT_OFFLINE — Ingresso {conflict.ticketId.slice(0, 8)}
          </Text>
          <Text style={styles.meta}>
            1ª entrada: {conflict.firstGate} ({conflict.firstScannedAt})
          </Text>
          <Text style={styles.meta}>
            2ª entrada: {conflict.secondGate} ({conflict.secondScannedAt})
          </Text>
        </View>
      ))}
    </View>
  );
}
