import { Volume2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ChildProfile } from '../domain/types';
import { ACCESSORY_ART, AvatarArt } from './art/AvatarArt';

export function speak(text: string, lang = 'nl-BE') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.85;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === lang) ?? window.speechSynthesis.getVoices().find((v) => v.lang.startsWith(lang.slice(0, 2)));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
  return true;
}

export function SpeakButton({ text, label = 'Lees voor', lang }: { text: string; label?: string; lang?: string }) {
  return (
    <button type="button" className="btn btn-soft !min-h-12 !px-3" onClick={() => speak(text, lang)} aria-label={`${label}: ${text}`}>
      <Volume2 aria-hidden size={22} />
    </button>
  );
}

export function Avatar({ child, size = 56 }: { child: Pick<ChildProfile, 'avatar' | 'name'>; size?: number }) {
  if (child.avatar.parts) {
    return (
      <span className="inline-grid place-items-center rounded-full bg-soft" style={{ width: size, height: size }}>
        <AvatarArt parts={child.avatar.parts} accessories={child.avatar.accessories.filter((a) => Object.hasOwn(ACCESSORY_ART, a))} size={size} label={`Avatar van ${child.name}`} />
      </span>
    );
  }
  const acc = child.avatar.accessories.find((a) => !Object.hasOwn(ACCESSORY_ART, a));
  return (
    <span className="relative inline-grid place-items-center rounded-full bg-soft" style={{ width: size, height: size, fontSize: size * 0.55 }} aria-label={`Avatar van ${child.name}`} role="img">
      {child.avatar.emoji}
      {acc && (
        <span className="absolute -top-2 -right-1" style={{ fontSize: size * 0.35 }} aria-hidden>
          {acc}
        </span>
      )}
    </span>
  );
}

export function Meter({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label} className="h-4 w-full overflow-hidden rounded-full bg-soft">
      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function TopBar({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="no-print mx-auto flex max-w-5xl items-center gap-3 px-4 pt-4">
      {onBack && (
        <button className="btn btn-ghost !min-h-12" onClick={onBack}>
          Terug
        </button>
      )}
      <h1 className="flex-1 text-2xl font-bold">{title}</h1>
      {right}
    </header>
  );
}

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <main className={`mx-auto ${wide ? 'max-w-6xl' : 'max-w-5xl'} px-4 pb-28 pt-4`}>{children}</main>;
}
