// TODO(leesinstellingen): plaatshouder voor route { name: 'leesinstellingen', childId }.
// Het echte scherm (lees- en dyslexie-instellingen per kind) wordt apart gebouwd;
// vervang dan deze plaatshouder in App.tsx. Toont geen instellingen zonder ouderpincode.
import { Glasses } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { Page, TopBar } from '../../components/ui';

export default function ReadingSettingsPlaceholder({ childId }: { childId: string }) {
  const { go, profiles } = useApp();
  const child = profiles.find((p) => p.id === childId);
  const back = () => go({ name: 'parentGate', next: 'parent' });
  return (
    <>
      <TopBar title="Leesinstellingen" onBack={back} />
      <Page>
        <section className="card grid gap-3" data-testid="leesinstellingen-plaatshouder">
          <h2 className="flex items-center gap-2 text-2xl font-bold"><Glasses aria-hidden /> Leesinstellingen{child ? ` van ${child.name}` : ''}</h2>
          <p>Dit scherm komt eraan. Tot dan stel je lettertype, lettergrepen, voorlezen en leesliniaal in bij het ouderdashboard, tabblad “Persoonlijke leerondersteuning”.</p>
          <button type="button" className="btn justify-self-start" onClick={back}>Terug naar het ouderdashboard</button>
        </section>
      </Page>
    </>
  );
}
