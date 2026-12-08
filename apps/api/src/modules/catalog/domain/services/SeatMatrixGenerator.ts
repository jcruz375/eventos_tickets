import {
  MAX_GRID_COLS,
  MAX_GRID_ROWS,
  MAX_SEATS_PER_SECTOR,
} from '@/modules/catalog/domain/constants.js';
import { Seat } from '@/modules/catalog/domain/entities/Seat.js';
import { InvalidSectorConfigError } from '@/modules/catalog/domain/errors/InvalidSectorConfigError.js';
import type { IGridConfig } from '@/modules/catalog/domain/types.js';

export interface IGeneratedSeatMatrix {
  normalizedConfig: IGridConfig;
  seats: Seat[];
  activeCapacity: number;
}

export function generateSeatMatrix(sectorId: string, config: IGridConfig): IGeneratedSeatMatrix {
  const normalizedRows = config.rows.map((row) => row.trim().toUpperCase()).filter(Boolean);
  if (normalizedRows.length === 0 || normalizedRows.length > MAX_GRID_ROWS) {
    throw new InvalidSectorConfigError(`A grade deve possuir entre 1 e ${MAX_GRID_ROWS} fileiras.`);
  }

  if (new Set(normalizedRows).size !== normalizedRows.length) {
    throw new InvalidSectorConfigError('Os rótulos das fileiras da grade devem ser únicos.');
  }

  if (!Number.isInteger(config.cols) || config.cols < 1 || config.cols > MAX_GRID_COLS) {
    throw new InvalidSectorConfigError(
      `O número de colunas deve ser um inteiro entre 1 e ${MAX_GRID_COLS}.`,
    );
  }

  if (normalizedRows.length * config.cols > MAX_SEATS_PER_SECTOR) {
    throw new InvalidSectorConfigError(
      `A grade excede o limite máximo de ${MAX_SEATS_PER_SECTOR} assentos por setor.`,
    );
  }

  const aisleAfterCols = Array.from(new Set(config.aisleAfterCols))
    .filter((col) => Number.isInteger(col) && col >= 1 && col < config.cols)
    .sort((a, b) => a - b);

  const rowSet = new Set(normalizedRows);
  const aisleAfterRows = Array.from(
    new Set(config.aisleAfterRows.map((row) => row.trim().toUpperCase())),
  ).filter((row) => rowSet.has(row));

  const blockedSet = new Set(
    config.blockedCodes.map((code) => code.trim().toUpperCase()).filter(Boolean),
  );

  const seats: Seat[] = [];
  const validBlockedCodes: string[] = [];
  let activeCapacity = 0;

  for (const rowLabel of normalizedRows) {
    for (let colNumber = 1; colNumber <= config.cols; colNumber += 1) {
      const code = `${rowLabel}${colNumber}`;
      const isBlocked = blockedSet.has(code);
      if (isBlocked) {
        validBlockedCodes.push(code);
      } else {
        activeCapacity += 1;
      }
      seats.push(
        Seat.create({
          sectorId,
          rowLabel,
          colNumber,
          isBlocked,
        }),
      );
    }
  }

  if (activeCapacity < 1) {
    throw new InvalidSectorConfigError('A grade deve possuir ao menos 1 assento disponível.');
  }

  return {
    normalizedConfig: {
      rows: normalizedRows,
      cols: config.cols,
      aisleAfterCols,
      aisleAfterRows,
      blockedCodes: validBlockedCodes,
    },
    seats,
    activeCapacity,
  };
}
