import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { ISectorMapProps } from './props';
import { styles } from './styles';

function formatPrice(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;
}

export function SectorMap({
  sectors,
  selectedSectorId,
  selectedSeatIds,
  onSelectSector,
  onToggleSeat,
}: ISectorMapProps): React.JSX.Element {
  const selectedSector = sectors.find((s) => s.id === selectedSectorId) ?? null;

  return (
    <View style={styles.container}>
      <View style={styles.stage}>
        <Text style={styles.stageText}>PALCO</Text>
      </View>

      <View style={styles.sectorsGrid}>
        {sectors.map((sector) => {
          const isSelected = sector.id === selectedSectorId;
          return (
            <Pressable
              key={sector.id}
              testID={`sector-zone-${sector.id}`}
              style={[styles.sectorBox, isSelected ? styles.sectorBoxSelected : null]}
              onPress={() => onSelectSector(sector.id)}
            >
              <View>
                <Text style={styles.sectorName}>{sector.name}</Text>
                <Text style={styles.sectorMeta}>
                  {sector.availableCount} disponíveis ·{' '}
                  {sector.kind === 'SEATED' ? 'Assentos numerados' : 'Pista / Geral'}
                </Text>
              </View>
              <Text style={styles.sectorPrice}>{formatPrice(sector.activeBatchPriceCents)}</Text>
            </Pressable>
          );
        })}
      </View>

      {selectedSector && selectedSector.kind === 'SEATED' ? (
        <View style={styles.seatsSection}>
          <Text style={styles.seatsTitle}>Selecione os assentos ({selectedSector.name})</Text>
          <View style={styles.seatsGrid}>
            {selectedSector.seats.map((seat) => {
              const isUnavailable = seat.isBlocked || seat.status !== 'AVAILABLE';
              const isSelected = selectedSeatIds.includes(seat.id);
              return (
                <Pressable
                  key={seat.id}
                  testID={`seat-cell-${seat.id}`}
                  disabled={isUnavailable}
                  style={[
                    styles.seatButton,
                    isSelected ? styles.seatButtonSelected : null,
                    isUnavailable ? styles.seatButtonDisabled : null,
                  ]}
                  onPress={() => onToggleSeat(seat.id)}
                >
                  <Text style={[styles.seatText, isSelected ? styles.seatTextSelected : null]}>
                    {seat.code}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}
