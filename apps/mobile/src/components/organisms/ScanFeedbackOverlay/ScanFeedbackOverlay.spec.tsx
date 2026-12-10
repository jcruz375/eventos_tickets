import { fireEvent, render } from '@testing-library/react-native';
import { ScanFeedbackOverlay } from './ScanFeedbackOverlay';

describe('ScanFeedbackOverlay', () => {
  it('renders GREEN approved feedback with owner, sector and tier', () => {
    const onDismiss = jest.fn();
    const { getByText } = render(
      <ScanFeedbackOverlay
        feedback={{
          result: 'APPROVED',
          color: 'GREEN',
          message: 'Entrada liberada!',
          ticketId: 't-1',
          ownerName: 'Maria',
          sectorName: 'Pista',
          pricingTier: 'HALF',
          clientScanId: 'scan-1',
        }}
        onDismiss={onDismiss}
      />,
    );

    expect(getByText('LIBERADO')).toBeTruthy();
    expect(getByText('Titular: Maria')).toBeTruthy();
    expect(getByText('Tipo: Meia-entrada')).toBeTruthy();
    fireEvent.press(getByText('Próximo'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
