import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

/** While `open`, the Back button of an Android phone closes this instead of leaving the page. */
export function useBackButton(open: boolean, close: () => void) {
  const focused = useIsFocused();
  const latest = useRef(close);
  useEffect(() => { latest.current = close; });
  useEffect(() => {
    if (Platform.OS !== 'android' || !open || !focused) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => back.remove();
  }, [open, focused]);
}
