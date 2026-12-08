// Vangt het installatievoorstel van Chrome op, zodat we zelf een knop kunnen tonen.
type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

let deferred: PromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function initInstallCapture() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as PromptEvent; notify(); });
  window.addEventListener('appinstalled', () => { deferred = null; notify(); });
}

export const canPromptInstall = () => deferred !== null;
export const isInstalled = () =>
  typeof window !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);

export function onInstallChange(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'niet-beschikbaar'> {
  if (!deferred) return 'niet-beschikbaar';
  const ev = deferred;
  deferred = null;
  await ev.prompt();
  const { outcome } = await ev.userChoice;
  notify();
  return outcome;
}

export function deviceHint(ua = navigator.userAgent): 'samsung' | 'android' | 'ios' | 'pc' {
  if (/SamsungBrowser/i.test(ua)) return 'samsung';
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  return 'pc';
}

/** 7.0: fijnere toesteldetectie voor het installatiecentrum. */
export type Platform = 'android' | 'iphone' | 'ipad' | 'windows' | 'mac' | 'andere';
export type Browser = 'chrome' | 'edge' | 'samsung' | 'safari' | 'firefox' | 'andere';

export function detectPlatform(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent, touchPoints = typeof navigator === 'undefined' ? 0 : navigator.maxTouchPoints ?? 0): { platform: Platform; browser: Browser } {
  let platform: Platform = 'andere';
  if (/Android/i.test(ua)) platform = 'android';
  else if (/iPhone|iPod/i.test(ua)) platform = 'iphone';
  else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) platform = 'ipad'; // iPadOS doet zich voor als Mac
  else if (/Windows/i.test(ua)) platform = 'windows';
  else if (/Macintosh/i.test(ua)) platform = 'mac';
  let browser: Browser = 'andere';
  if (/SamsungBrowser/i.test(ua)) browser = 'samsung';
  else if (/Edg(e|A|iOS)?\//i.test(ua)) browser = 'edge';
  else if (/Firefox|FxiOS/i.test(ua)) browser = 'firefox';
  else if (/Chrome|CriOS|Chromium/i.test(ua)) browser = 'chrome';
  else if (/Safari/i.test(ua)) browser = 'safari';
  return { platform, browser };
}
