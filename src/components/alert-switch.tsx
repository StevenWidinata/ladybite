import { askForAlerts } from '@/features/alerts/notify';
import { useEvening } from '@/features/evening/use-evening';

import { Check } from './controls';

/** Asks for permission only after the buyer says yes here. */
export function AlertSwitch() {
  const evening = useEvening();
  const toggle = async () => {
    if (evening.alerts) return evening.setAlerts(false);
    const access = await askForAlerts().catch(() => 'missing' as const);
    if (access === 'granted') {
      evening.setAlerts(true);
      return evening.say('Siap, nanti kami kabari');
    }
    evening.say(access === 'denied' ? 'Notifikasinya diblokir. Izinkan dulu dari pengaturan.' : 'Notifikasi tidak tersedia di sini');
  };
  return (
    <Check
      label="Kabari saya kalau ada roti murah"
      note="Untuk sekarang hanya di perangkat ini, selama Ladybite terbuka"
      checked={evening.alerts}
      onPress={() => void toggle()}
    />
  );
}
