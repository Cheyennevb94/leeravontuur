import { useEffect, useState, useSyncExternalStore } from 'react';
import { applyUpdate, dismissOfflineReady, dismissUpdate, getUpdateState, shouldShowUpdate, subscribeUpdate } from './update';

/**
 * Offline-status en een vriendelijke updatemelding (vervangt components/UpdatePrompt).
 * De updatemelding verschijnt nooit tijdens een les (zie setLessonActive in ./update).
 */
export function UpdateBanner() {
  const s = useSyncExternalStore(subscribeUpdate, getUpdateState, getUpdateState);
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  useEffect(() => {
    if (!s.offlineReady) return;
    const t = setTimeout(dismissOfflineReady, 4000);
    return () => clearTimeout(t);
  }, [s.offlineReady]);

  const showUpdate = shouldShowUpdate(s);
  const showReady = s.offlineReady && online && !s.lessonActive;
  if (!showUpdate && !showReady && online) return null;
  return (
    <div className="no-print inst-banner" role="status">
      {!online && <span>Je bent offline. Alles werkt gewoon verder.</span>}
      {showReady && <span>De app werkt nu ook zonder internet.</span>}
      {showUpdate && <span>Er is een nieuwe versie. Je gegevens blijven bewaard. Ze komt ook vanzelf als je de app even sluit.</span>}
      {showUpdate && <button className="btn !min-h-10" onClick={() => { void applyUpdate(); }}>Bijwerken</button>}
      {(showReady || showUpdate) && (
        <button className="btn btn-soft !min-h-10" onClick={() => { dismissOfflineReady(); dismissUpdate(); }}>Sluiten</button>
      )}
    </div>
  );
}
