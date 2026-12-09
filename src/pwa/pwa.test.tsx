import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { detectPlatform } from './install';
import { LESSON_FLAG_KEY, LESSON_FLAG_MAX_MS, __simulateUpdate, applyUpdate, autoUpdateWhenHidden, dismissUpdate, getUpdateState, isBusyRoute, isLessonActive, setLessonActive, shouldShowUpdate } from './update';
import { UpdateBanner } from './UpdateBanner';
import { InstallCenter, shareUrl } from '../screens/InstallCenter';

beforeEach(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  cleanup();
  setLessonActive(false);
  dismissUpdate();
  localStorage.clear();
});

describe('toesteldetectie', () => {
  it('herkent Android, iPhone, iPad (ook als "Mac" met touch) en Windows', () => {
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/131 Safari/537.36', 5)).toEqual({ platform: 'android', browser: 'chrome' });
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14) SamsungBrowser/26.0 Chrome/122 Safari/537.36', 5).browser).toBe('samsung');
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1', 5)).toEqual({ platform: 'iphone', browser: 'safari' });
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/131 Mobile/15E148 Safari/604.1', 5).browser).toBe('chrome');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', 5).platform).toBe('ipad');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', 0).platform).toBe('mac');
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36 Edg/131', 0)).toEqual({ platform: 'windows', browser: 'edge' });
  });
});

describe('veilige updates', () => {
  it('lesvlag: aan/uit, in localStorage, en vervalt na 3 uur', () => {
    expect(isLessonActive()).toBe(false);
    setLessonActive(true);
    expect(isLessonActive()).toBe(true);
    expect(localStorage.getItem(LESSON_FLAG_KEY)).not.toBeNull();
    setLessonActive(false);
    expect(isLessonActive()).toBe(false);
    // een ander tabblad zette de vlag
    localStorage.setItem(LESSON_FLAG_KEY, String(Date.now()));
    expect(isLessonActive()).toBe(true);
    expect(isLessonActive(Date.now() + LESSON_FLAG_MAX_MS + 1)).toBe(false);
  });

  it('lesschermen zijn "bezig"', () => {
    expect(isBusyRoute('lesson')).toBe(true);
    expect(isBusyRoute('dicteeRun')).toBe(true);
    expect(isBusyRoute('home')).toBe(false);
    expect(isBusyRoute('parent')).toBe(false);
  });

  it('bijwerken weigert tijdens een les en werkt daarna wel', async () => {
    const update = vi.fn(async () => {});
    __simulateUpdate(update);
    setLessonActive(true);
    expect(shouldShowUpdate()).toBe(false);
    expect(await applyUpdate()).toBe('les-bezig');
    expect(update).not.toHaveBeenCalled();
    setLessonActive(false);
    expect(shouldShowUpdate()).toBe(true);
    expect(await applyUpdate()).toBe('bijgewerkt');
    expect(update).toHaveBeenCalledWith(true);
    expect(getUpdateState().updating).toBe(true);
  });

  it('bijwerken laat IndexedDB staan (raakt de database niet aan)', async () => {
    const del = vi.spyOn(indexedDB, 'deleteDatabase');
    __simulateUpdate(async () => {});
    await applyUpdate();
    expect(del).not.toHaveBeenCalled();
  });

  it('banner: verschijnt niet tijdens een les, wel daarna', () => {
    __simulateUpdate();
    act(() => setLessonActive(true));
    render(<UpdateBanner />);
    expect(screen.queryByText(/nieuwe versie/)).toBeNull();
    act(() => setLessonActive(false));
    expect(screen.getByText(/Er is een nieuwe versie/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sluiten' }));
    expect(screen.queryByText(/nieuwe versie/)).toBeNull();
  });
});

describe('automatisch bijwerken', () => {
  it('werkt vanzelf bij als de app naar de achtergrond gaat en er geen les bezig is', () => {
    const update = vi.fn(async () => {});
    __simulateUpdate(update);
    expect(autoUpdateWhenHidden(false)).toBe(false);
    expect(autoUpdateWhenHidden(true)).toBe(true);
    expect(update).toHaveBeenCalledWith(true);
  });
  it('werkt nooit vanzelf bij tijdens een les', () => {
    const update = vi.fn(async () => {});
    __simulateUpdate(update);
    setLessonActive(true);
    expect(autoUpdateWhenHidden(true)).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });
  it('doet niets zonder klaarstaande update', () => {
    dismissUpdate();
    expect(autoUpdateWhenHidden(true)).toBe(false);
  });
});

describe('wat is er nieuw', () => {
  it('de nieuwste notitie hoort bij de versie in package.json', async () => {
    const { latestNote } = await import('./releaseNotes');
    const pkg = await import('../../package.json');
    expect(latestNote().version).toBe(pkg.version);
  });
});

describe('installatiecentrum', () => {
  it('toont stappen voor alle toestellen en een QR-code zonder zoekparameters', () => {
    render(<InstallCenter />);
    expect(screen.getByRole('heading', { name: 'App installeren' })).toBeInTheDocument();
    for (const t of ['Android-tablet of -gsm', 'iPhone', 'iPad', 'Windows-computer']) expect(screen.getByText(t)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /QR-code met het adres/ })).toBeInTheDocument();
    expect(shareUrl({ origin: 'https://voorbeeld.be' })).toBe('https://voorbeeld.be/');
  });
});

describe('lesvlag over tabbladen heen', () => {
  it('een ander tabblad zonder les wist de vlag van een tabblad met les niet', () => {
    localStorage.setItem(LESSON_FLAG_KEY, JSON.stringify({ anderTabblad: Date.now() }));
    setLessonActive(false);
    window.__lvLessonActive = false;
    expect(isLessonActive()).toBe(true);
    localStorage.removeItem(LESSON_FLAG_KEY);
  });
});
