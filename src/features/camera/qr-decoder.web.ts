/**
 * Points expo-camera's fallback QR decoder at our own copy of the file.
 * Without this it is downloaded from a public CDN on first scan.
 * Both packages must stay on the versions expo-camera installs, or the file will not fit.
 */
export async function loadQrDecoder() {
  if ('BarcodeDetector' in globalThis) return;
  const [{ prepareZXingModule }, { default: file }] = await Promise.all([
    import('barcode-detector'),
    import('zxing-wasm/reader/zxing_reader.wasm'),
  ]);
  // Metro hands out an asset object where the package's own types promise a string.
  const asset = file as string | { uri: string };
  const url = typeof asset === 'string' ? asset : asset.uri;
  prepareZXingModule({
    overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? url : prefix + path) },
  });
}
