import { useEffect, useState, useSyncExternalStore } from 'react';
import { applyUpdate, CURRENT, dismissJustUpdated, dismissOfflineReady, dismissUpdate, getUpdateState, shouldShowUpdate, subscribeUpdate } from './update';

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

  useEffect(() => {
    if (!s.justUpdated) return;
    const t = setTimeout(dismissJustUpdated, 8000);
    return () => clearTimeout(t);
  }, [s.justUpdated]);

  const showUpdate = shouldShowUpdate(s);
  if (s.justUpdated && !showUpdate) {
    const same = s.justUpdated.from.build === CURRENT.build;
    return (
      <div className="no-print inst-banner" role="status" data-testid="bijgewerkt">
        <span>{same ? `Je hebt al de nieuwste versie (${CURRENT.version}, build ${CURRENT.build}).` : `Bijgewerkt naar versie ${CURRENT.version} (build ${CURRENT.build}). Je gegevens zijn bewaard.`}</span>
        <button className="btn btn-soft !min-h-10" onClick={dismissJustUpdated}>Sluiten</button>
      </div>
    );
  }
  const showReady = s.offlineReady && online && !s.lessonActive;
  if (!showUpdate && !showReady && online) return null;
  return (
    <div className="no-print inst-banner" role="status">
      {!online && <span>Je bent offline. Alles werkt gewoon verder.</span>}
      {showReady && <span>De app werkt nu ook zonder internet.</span>}
      {showUpdate && (
        <span>
          {s.offered ? `Nieuwe versie ${s.offered.version} (build ${s.offered.build}) staat klaar; je hebt nu ${CURRENT.version} (build ${CURRENT.build}).` : 'Er is een nieuwe versie.'}{' '}
          Je gegevens blijven bewaard. Ze komt ook vanzelf als je de app even sluit.
        </span>
      )}
      {showUpdate && <button className="btn !min-h-10" onClick={() => { void applyUpdate(); }}>Bijwerken</button>}
      {(showReady || showUpdate) && (
        <button className="btn btn-soft !min-h-10" onClick={() => { dismissOfflineReady(); dismissUpdate(); }}>Sluiten</button>
      )}
    </div>
  );
}
