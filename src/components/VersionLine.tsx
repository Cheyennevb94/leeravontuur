import { RELEASE_NOTES } from '../pwa/releaseNotes';

// Zichtbaar versienummer (uit package.json via Vite `define`).
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'onbekend';
/** Korte Git-commit van deze build (zie vite.config.ts). */
export const APP_BUILD: string = typeof __APP_BUILD__ === 'string' ? __APP_BUILD__ : 'onbekend';

export function VersionLine({ className = '', notes = false }: { className?: string; notes?: boolean }) {
  const build = <span data-testid="app-build"> · build {APP_BUILD}</span>;
  const line = <p className={`text-sm ${className}`}><span data-testid="app-versie">Versie {APP_VERSION}</span>{build}</p>;
  if (!notes) return line;
  return (
    <div className={className}>
      <p className="text-sm"><span data-testid="app-versie">Versie {APP_VERSION}</span>{build}</p>
      <details className="mt-1 text-sm" data-testid="wat-is-nieuw">
        <summary className="cursor-pointer font-bold">Wat is er nieuw?</summary>
        {RELEASE_NOTES.map((n) => (
          <div key={n.version} className="mt-2">
            <p className="font-bold">{n.version} · {n.date}</p>
            <ul className="ml-5 list-disc">{n.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        ))}
      </details>
    </div>
  );
}
