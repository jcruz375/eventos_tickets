import { type ComponentType, type ReactElement, useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { BaseButton } from '@/components/atoms/BaseButton';
import { ScanDebouncer } from '@/lib/checkin/localScannerValidator';
import type { IStaffCameraScannerProps } from './props';
import { styles } from './styles';

interface ICameraViewProps {
  style?: object;
  barcodeScannerSettings?: { barcodeTypes: string[] };
  onBarcodeScanned?: (result: { data: string }) => void;
}

function loadExpoCameraView(): ComponentType<ICameraViewProps> | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-camera') as { CameraView?: ComponentType<ICameraViewProps> };
    return mod?.CameraView ?? null;
  } catch {
    return null;
  }
}

export function StaffCameraScanner({
  onQrScanned,
  isPaused = false,
}: IStaffCameraScannerProps): ReactElement {
  const [manualPayload, setManualPayload] = useState('');
  const debouncer = useMemo(() => new ScanDebouncer(2000), []);
  const CameraViewComponent = useMemo(() => loadExpoCameraView(), []);

  const handleBarcode = (result: { data: string }): void => {
    if (isPaused || !result.data) {
      return;
    }
    if (debouncer.shouldProcess(result.data)) {
      onQrScanned(result.data);
    }
  };

  const handleManualSubmit = (): void => {
    const trimmed = manualPayload.trim();
    if (!trimmed) {
      return;
    }
    onQrScanned(trimmed);
    setManualPayload('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.cameraBox}>
        {CameraViewComponent ? (
          <CameraViewComponent
            style={{ width: '100%', height: '100%' }}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarcode}
          />
        ) : (
          <Text style={styles.fallbackText}>
            Câmera disponível ao instalar expo-camera. Use o campo abaixo para simular leitura.
          </Text>
        )}
      </View>

      <View style={styles.manualBox}>
        <TextInput
          style={styles.input}
          placeholder="Payload QR (ticketId:version:totp)"
          value={manualPayload}
          onChangeText={setManualPayload}
          autoCapitalize="none"
        />
        <BaseButton label="Validar QR" onPress={handleManualSubmit} />
      </View>
    </View>
  );
}
