import { useState, type ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export type TMobileQueuePhase = 'NOT_JOINED' | 'WAITING_ROOM' | 'IN_QUEUE' | 'ADMITTED';

export interface IWaitingRoomScreenProps {
  eventTitle?: string;
  initialPhase?: TMobileQueuePhase;
  initialPosition?: number | null;
  initialTotal?: number;
  onJoinQueue?: () => void;
}

export default function WaitingRoomScreen({
  eventTitle = 'Sala de Espera',
  initialPhase = 'WAITING_ROOM',
  initialPosition = null,
  initialTotal = 0,
  onJoinQueue,
}: IWaitingRoomScreenProps): ReactElement {
  const [phase] = useState<TMobileQueuePhase>(initialPhase);
  const positionText = initialPosition !== null ? `#${initialPosition}` : '—';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{eventTitle}</Text>
      <Text style={styles.phase}>Status: {phase}</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Sua posição</Text>
        <Text style={styles.value}>{positionText}</Text>
        <Text style={styles.label}>Total na fila: {initialTotal}</Text>
      </View>
      {phase === 'NOT_JOINED' && onJoinQueue ? (
        <Pressable style={styles.button} onPress={onJoinQueue}>
          <Text style={styles.buttonText}>Entrar na Fila</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#ffffff',
    gap: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  phase: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0369a1',
  },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    gap: 6,
  },
  label: {
    fontSize: 13,
    color: '#64748b',
  },
  value: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#0f172a',
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
