import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { BaseButton } from '@/components/atoms/BaseButton';
import { BaseQrCode } from '@/components/atoms/BaseQrCode';
import {
  TOTP_PERIOD_SECONDS,
  buildTicketQrPayload,
  generateTotpCode,
  getTotpRemainingSeconds,
} from '@/lib/totp/totp';
import type { ITicketWalletCardProps } from './props';
import { styles } from './styles';

export function TicketWalletCard({
  ticket,
  nowMs,
  onPressTransfer,
}: ITicketWalletCardProps): React.JSX.Element {
  const [tickMs, setTickMs] = useState<number>(() => nowMs ?? Date.now());

  useEffect(() => {
    if (nowMs !== undefined) {
      setTickMs(nowMs);
      return;
    }
    const timer = setInterval(() => {
      setTickMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [nowMs]);

  const isActive = ticket.status === 'ACTIVE' && Boolean(ticket.totpSecret);
  const remainingSeconds = useMemo(() => getTotpRemainingSeconds(tickMs), [tickMs]);
  const progressPercent = Math.round((remainingSeconds / TOTP_PERIOD_SECONDS) * 100);

  const totpCode = useMemo(() => {
    if (!isActive || !ticket.totpSecret) {
      return '';
    }
    return generateTotpCode(ticket.totpSecret, tickMs);
  }, [isActive, ticket.totpSecret, tickMs]);

  const qrPayload = useMemo(() => {
    if (!isActive || !ticket.totpSecret) {
      return '';
    }
    return buildTicketQrPayload(ticket.id, ticket.transferVersion, ticket.totpSecret, tickMs);
  }, [isActive, ticket.id, ticket.transferVersion, ticket.totpSecret, tickMs]);

  const formattedCode = totpCode ? `${totpCode.slice(0, 4)} ${totpCode.slice(4)}` : '';
  const tierLabel = ticket.pricingTier === 'HALF' ? 'Meia-entrada' : 'Inteira';
  const seatLabel = ticket.seatCode ? `Assento ${ticket.seatCode}` : 'Pista / Geral';

  const handleTransferPress = (): void => {
    onPressTransfer?.(ticket.id);
  };

  return (
    <View style={styles.card} testID={`ticket-wallet-card-${ticket.id}`}>
      <View style={styles.header}>
        <Text style={styles.eventTitle}>{ticket.eventTitle}</Text>
        <Text style={styles.metaText}>{ticket.eventVenueName}</Text>
        <Text style={styles.metaText}>
          {new Date(ticket.eventStartsAt).toLocaleString('pt-BR')}
        </Text>
      </View>

      <View style={styles.badgesRow}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{ticket.sectorName}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{seatLabel}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{tierLabel}</Text>
        </View>
      </View>

      {isActive ? (
        <View style={styles.qrSection}>
          <BaseQrCode payload={qrPayload} testID={`ticket-qr-${ticket.id}`} />
          <Text style={styles.totpCode} testID={`ticket-totp-${ticket.id}`}>
            {formattedCode}
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
          <Text style={styles.countdownText}>
            Atualiza em {remainingSeconds}s · Versão {ticket.transferVersion}
          </Text>
        </View>
      ) : (
        <View style={styles.inactiveBox}>
          <Text style={styles.inactiveText}>Status: {ticket.status}</Text>
        </View>
      )}

      {ticket.status === 'ACTIVE' && onPressTransfer ? (
        <BaseButton label="Transferir ingresso" variant="secondary" onPress={handleTransferPress} />
      ) : null}
    </View>
  );
}
