// Audit 8/12: dit toestel in de lijst "Gezin & apparaten".
// Een willekeurige id per installatie (geen vingerafdruk, geen kindgegevens),
// een naam die de ouder kiest en de soort toestel (afgeleid uit de browser).
export type Platform = 'android' | 'ios' | 'windows' | 'mac' | 'linux' | 'chromeos' | 'onbekend';
const ID_KEY = 'lv-device-id';
const NAME_KEY = 'lv-device-name';

export function platformFrom(ua: string, touchPoints = 0): Platform {
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  // iPadOS doet zich voor als Mac, maar heeft een aanraakscherm.
  if (/macintosh|mac os x/i.test(ua)) return touchPoints > 1 ? 'ios' : 'mac';
  if (/cros/i.test(ua)) return 'chromeos';
  if (/windows/i.test(ua)) return 'windows';
  if (/linux/i.test(ua)) return 'linux';
  return 'onbekend';
}

export const PLATFORM_LABEL: Record<Platform, string> = { android: 'Android', ios: 'iPhone/iPad', windows: 'Windows-pc', mac: 'Mac', linux: 'Linux-pc', chromeos: 'Chromebook', onbekend: 'Toestel' };

export function defaultDeviceName(p: Platform, touchPoints = 0): string {
  if (p === 'android') return touchPoints > 0 ? 'Android-toestel' : 'Android';
  return PLATFORM_LABEL[p];
}

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export interface ThisDevice { id: string; name: string; platform: Platform }
/** Id en naam van dit toestel (lokaal bewaard). */
export function thisDevice(): ThisDevice {
  const nav = typeof navigator !== 'undefined' ? navigator : ({ userAgent: '', maxTouchPoints: 0 } as Navigator);
  const platform = platformFrom(nav.userAgent ?? '', nav.maxTouchPoints ?? 0);
  let id = '';
  let name = '';
  try {
    id = localStorage.getItem(ID_KEY) ?? '';
    name = localStorage.getItem(NAME_KEY) ?? '';
    if (!isUuid(id)) { id = crypto.randomUUID(); localStorage.setItem(ID_KEY, id); }
  } catch { id = id || crypto.randomUUID(); }
  return { id, name: (name || defaultDeviceName(platform, nav.maxTouchPoints ?? 0)).slice(0, 40), platform };
}
export function setThisDeviceName(name: string) {
  const clean = name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
  if (clean) localStorage.setItem(NAME_KEY, clean);
}
