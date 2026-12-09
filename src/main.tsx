import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';
import { AppProvider } from './app/AppContext';
import { WORKBOOKS, WorkbookDocument } from './print/WorkbookDocument';
import { adaptFromParams } from './print/adapt';
import { initInstallCapture } from './pwa/install';
import { initUpdates } from './pwa/update';
import { checkWhisperCrash } from './speech/whisper';

initInstallCapture();
// 7.0: QR-code van de ouder-gsm (?koppel=12345678): code bewaren voor het koppelscherm en uit de adresbalk halen.
{
  const m = /[?&]koppel=(\d{8})\b/.exec(location.search);
  if (m) {
    try { sessionStorage.setItem('lv-koppelcode', m[1]); } catch { /* privémodus */ }
    history.replaceState(null, '', location.pathname);
  }
}
void initUpdates();
// Is de pagina vorige keer gecrasht tijdens Whisper? Dan staat Whisper nu uit (nooit vanzelf opnieuw).
checkWhisperCrash();

// Losse werkboekweergave voor PDF-export (scripts/make-pdfs.mjs): ?werkboek=rek2&van=1&tot=52
// Bevat geen kindgegevens en opent de database niet.
const params = new URLSearchParams(location.search);
const book = WORKBOOKS.find((b) => b.id === params.get('werkboek'));
const root = createRoot(document.getElementById('root')!);
if (book) {
  const clamp = (v: string | null, d: number) => Math.max(1, Math.min(52, Number(v) || d));
  document.documentElement.dataset.print = 'true';
  document.title = `Mijn Leeravontuur – ${book.title}`;
  root.render(<WorkbookDocument book={book} from={clamp(params.get('van'), 1)} to={clamp(params.get('tot'), 52)} adapt={adaptFromParams(params)} />);
} else {
  root.render(
    <StrictMode>
      <AppProvider>
        <App />
      </AppProvider>
    </StrictMode>
  );
}
