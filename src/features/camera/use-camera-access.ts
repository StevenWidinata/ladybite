import { Camera, CameraView } from 'expo-camera';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

export type CameraAccess = 'asking' | 'ready' | 'denied' | 'blocked' | 'missing' | 'insecure' | 'broken';

async function askForCamera(): Promise<CameraAccess> {
  if (Platform.OS === 'web') {
    // Browsers hide the camera completely on plain http, except on localhost.
    if (!globalThis.isSecureContext) return 'insecure';
    if (!(await CameraView.isAvailableAsync())) return 'missing';
  }
  const answer = await Camera.requestCameraPermissionsAsync();
  if (answer.granted) return 'ready';
  return answer.canAskAgain ? 'denied' : 'blocked';
}

/** Asks for the camera as soon as the screen that needs it opens. */
export function useCameraAccess() {
  const [access, setAccess] = useState<CameraAccess>('asking');
  const mounted = useRef(true);
  const ask = useCallback(() => {
    setAccess('asking');
    askForCamera()
      .catch((): CameraAccess => 'broken')
      .then((result) => mounted.current && setAccess(result));
  }, []);
  useEffect(() => {
    mounted.current = true;
    ask();
    return () => { mounted.current = false; };
  }, [ask]);
  const fail = useCallback(() => setAccess('broken'), []);
  return { access, ask, fail };
}
