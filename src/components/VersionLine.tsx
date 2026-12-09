// Zichtbaar versienummer (uit package.json via Vite `define`).
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'onbekend';

export function VersionLine({ className = '' }: { className?: string }) {
  return <p className={`text-sm opacity-80 ${className}`} data-testid="app-versie">Versie {APP_VERSION}</p>;
}
