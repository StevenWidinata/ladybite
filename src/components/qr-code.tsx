import qrcode from 'qrcode-generator';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Black on white with a quiet zone, so any scanner can read it. */
export function QrCode({ value, size }: { value: string; size: number }) {
  const qr = qrcode(0, 'M');
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return (
    <View role="img" accessibilityLabel={`Kode QR ${value}`} style={{ backgroundColor: '#fff' }}>
      <Svg width={size} height={size} viewBox={`-3 -3 ${n + 6} ${n + 6}`}><Path d={d} fill="#000" /></Svg>
    </View>
  );
}
