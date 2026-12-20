// Route { name: 'leesinstellingen', childId }: leesinstellingen en persoonlijke
// leerondersteuning van één kind, voor de ouder (achter de ouderpincode).
// Het ouderportaal linkt hiernaartoe; zonder ontgrendeling vraagt dit scherm eerst de pincode.
import { lazy, Suspense } from 'react';
import { useApp } from '../../app/AppContext';
import { Page, TopBar } from '../../components/ui';
import { ParentGate } from '../ParentGate';

const SupportSettings = lazy(() => import('./SupportSettings'));

export function LeesInstellingen({ childId }: { childId: string }) {
  const { go, profiles, parentUnlocked, setParentUnlocked, child } = useApp();
  const back = () => go({ name: 'parent' });
  if (!parentUnlocked) {
    return <ParentGate title="Leesinstellingen: voor ouders" onBack={() => go(child ? { name: 'home' } : { name: 'pick' })} onOk={() => setParentUnlocked(true)} />;
  }
  const kid = profiles.find((p) => p.id === childId);
  return (
    <>
      <TopBar title={kid ? `Leesinstellingen van ${kid.name}` : 'Leesinstellingen'} onBack={back} />
      <Page>
        {kid ? (
          <div className="mx-auto max-w-3xl" data-testid="leesinstellingen">
            <Suspense fallback={<p>Even laden…</p>}><SupportSettings key={kid.id} child={kid} /></Suspense>
          </div>
        ) : (
          <p className="card">Dit profiel bestaat niet (meer) op dit toestel.</p>
        )}
      </Page>
    </>
  );
}
