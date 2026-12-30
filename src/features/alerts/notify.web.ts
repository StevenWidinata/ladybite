import type { Alert, AlertAccess } from './notify.ts';

let tapped = () => {};

export async function askForAlerts(): Promise<AlertAccess> {
  if (!('Notification' in globalThis) || !globalThis.isSecureContext) return 'missing';
  return (await Notification.requestPermission()) === 'granted' ? 'granted' : 'denied';
}

/** Some phone browsers have no page notifications and throw here. The notice inside the app still shows. */
export async function showAlert({ title, body }: Alert) {
  const shown = new Notification(title, { body, lang: 'id', tag: 'penawaran' });
  shown.onclick = () => {
    window.focus();
    shown.close();
    tapped();
  };
}

export function onAlertTap(open: () => void) {
  tapped = open;
  return () => { tapped = () => {}; };
}
