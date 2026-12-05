import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/** Toont offline-status en een vriendelijke melding bij een nieuwe versie. */
export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], offlineReady: [offlineReady, setOfflineReady], updateServiceWorker } = useRegisterSW();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  useEffect(() => {
    if (!offlineReady) return;
    const t = setTimeout(() => setOfflineReady(false), 4000);
    return () => clearTimeout(t);
  }, [offlineReady, setOfflineReady]);
  if (!needRefresh && !offlineReady && online) return null;
  return (
    <div className="no-print fixed inset-x-0 bottom-3 z-50 mx-auto flex w-fit max-w-[95vw] flex-wrap items-center gap-3 rounded-2xl bg-surface p-3 shadow-lg" role="status">
      {!online && <span>Je bent offline. Alles werkt gewoon verder.</span>}
      {offlineReady && online && <span>De app werkt nu ook zonder internet.</span>}
      {needRefresh && <span>Er is een nieuwe versie.</span>}
      {needRefresh && <button className="btn !min-h-10" onClick={() => updateServiceWorker(true)}>Bijwerken</button>}
      {(offlineReady || needRefresh) && <button className="btn btn-soft !min-h-10" onClick={() => { setOfflineReady(false); setNeedRefresh(false); }}>Sluiten</button>}
    </div>
  );
}
