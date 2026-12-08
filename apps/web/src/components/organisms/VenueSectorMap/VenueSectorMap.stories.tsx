import { SectorAvailabilityStatus, SectorKind, SvgShapeKind } from '@eventos/graphql';
import type { Meta, StoryObj } from '@storybook/react';
import { VenueSectorMap } from './VenueSectorMap';

const meta: Meta<typeof VenueSectorMap> = {
  title: 'Organisms/VenueSectorMap',
  component: VenueSectorMap,
  tags: ['autodocs'],
};

export default meta;
type TStory = StoryObj<typeof VenueSectorMap>;

export const Default: TStory = {
  args: {
    mapLayout: {
      width: 800,
      height: 500,
      stageLabel: 'PALCO PRINCIPAL',
      stageRect: { x: 200, y: 20, width: 400, height: 60 },
    },
    sectors: [
      {
        id: 'sec-pista',
        name: 'Pista',
        kind: SectorKind.GeneralAdmission,
        availableCount: 320,
        totalCapacity: 500,
        status: SectorAvailabilityStatus.Available,
        svgShape: { kind: SvgShapeKind.Rect, x: 140, y: 120, width: 520, height: 140 },
      },
      {
        id: 'sec-camarote',
        name: 'Camarote',
        kind: SectorKind.GeneralAdmission,
        availableCount: 12,
        totalCapacity: 100,
        status: SectorAvailabilityStatus.Low,
        svgShape: { kind: SvgShapeKind.Rect, x: 60, y: 290, width: 220, height: 150 },
      },
      {
        id: 'sec-cadeira',
        name: 'Cadeira Numerada',
        kind: SectorKind.Seated,
        availableCount: 42,
        totalCapacity: 48,
        status: SectorAvailabilityStatus.Available,
        svgShape: { kind: SvgShapeKind.Rect, x: 320, y: 290, width: 420, height: 150 },
      },
    ],
    onSelectSector: () => undefined,
  },
};
