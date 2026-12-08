import { ChevronLeft, Volume2 } from 'lucide-react';
import { speaker } from '../speech/tts';
import type { ReactNode } from 'react';
import type { ChildProfile } from '../domain/types';
import { ACCESSORY_ART } from './art/AvatarArt';
import { lookOf } from '../domain/avatar';
import { AvatarView } from './avatar3d/AvatarView';

export function speak(text: string, lang = 'nl-BE') {
  // 7.0: via de centrale voorleesstem (gekozen stem, tempo, uitspraak van ×, €, breuken).
  return speaker.speak(text, { lang });
}

export function SpeakButton({ text, label = 'Lees voor', lang }: { text: string; label?: string; lang?: string }) {
  return (
    <button type="button" className="btn btn-soft !min-h-12 !px-3" onClick={() => speak(text, lang)} aria-label={`${label}: ${text}`}>
      <Volume2 aria-hidden size={22} />
    </button>
  );
}

export function Avatar({ child, size = 56 }: { child: Pick<ChildProfile, 'avatar' | 'name'>; size?: number }) {
  // 8.0: het volledige uiterlijk (3D waar het kan, anders 2D). Oude SVG-onderdelen worden omgezet.
  const look = lookOf(child.avatar);
  if (look) return <AvatarView look={look} size={size} label={`Avatar van ${child.name}`} />;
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

export function TopBar({ title, onBack, right, wide }: { title: string; onBack?: () => void; right?: ReactNode; wide?: boolean }) {
  return (
    <header className={`no-print mx-auto flex ${wide ? 'max-w-6xl' : 'max-w-5xl'} items-center gap-3 px-4 pt-4`}>
      {onBack && (
        <button className="btn btn-ghost !min-h-12 !pl-3" onClick={onBack}>
          <ChevronLeft aria-hidden size={22} /> Terug
        </button>
      )}
      <h1 className="min-w-0 flex-1 text-xl font-bold [overflow-wrap:break-word] hyphens-auto sm:text-2xl">{title}</h1>
      {right}
    </header>
  );
}

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <main className={`mx-auto ${wide ? 'max-w-6xl' : 'max-w-5xl'} px-4 pb-28 pt-4`}>{children}</main>;
}
