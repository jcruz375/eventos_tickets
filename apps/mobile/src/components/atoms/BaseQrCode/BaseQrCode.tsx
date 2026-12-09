import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { IBaseQrCodeProps } from './props';
import { styles } from './styles';

const MATRIX_SIZE = 21;

function isFinderCell(row: number, col: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= MATRIX_SIZE - 7;
  const inBottomLeft = row >= MATRIX_SIZE - 7 && col < 7;
  if (!inTopLeft && !inTopRight && !inBottomLeft) {
    return false;
  }
  const localRow = row < 7 ? row : row - (MATRIX_SIZE - 7);
  const localCol = col < 7 ? col : col - (MATRIX_SIZE - 7);
  if (localRow === 0 || localRow === 6 || localCol === 0 || localCol === 6) {
    return true;
  }
  return localRow >= 2 && localRow <= 4 && localCol >= 2 && localCol <= 4;
}

function buildMatrix(payload: string): boolean[][] {
  let seed = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    seed ^= payload.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const matrix: boolean[][] = [];
  for (let row = 0; row < MATRIX_SIZE; row += 1) {
    const line: boolean[] = [];
    for (let col = 0; col < MATRIX_SIZE; col += 1) {
      if (isFinderCell(row, col)) {
        const localRow = row < 7 ? row : row - (MATRIX_SIZE - 7);
        const localCol = col < 7 ? col : col - (MATRIX_SIZE - 7);
        const isBorder = localRow === 0 || localRow === 6 || localCol === 0 || localCol === 6;
        const isCenter = localRow >= 2 && localRow <= 4 && localCol >= 2 && localCol <= 4;
        line.push(isBorder || isCenter);
      } else {
        seed ^= (row + 1) * 31 + (col + 1) * 17;
        seed = Math.imul(seed, 16777619);
        line.push((seed & 1) === 1);
      }
    }
    matrix.push(line);
  }
  return matrix;
}

export function BaseQrCode({ payload, size = 168, testID }: IBaseQrCodeProps): React.JSX.Element {
  const cellSize = Math.floor(size / MATRIX_SIZE);
  const matrix = useMemo(() => buildMatrix(payload), [payload]);

  return (
    <View
      style={styles.container}
      accessibilityLabel={`QR Code ${payload}`}
      testID={testID ?? 'base-qr-code'}
    >
      <View style={styles.grid}>
        {matrix.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((isDark, colIndex) => (
              <View
                key={colIndex}
                style={[
                  { width: cellSize, height: cellSize },
                  isDark ? styles.cellDark : styles.cellLight,
                ]}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
