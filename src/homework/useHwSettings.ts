import { useCallback, useEffect, useState } from 'react';
import { getHwSettings, saveHwSettings } from './hwRepo';
import { DEFAULT_HW_SETTINGS, type HwSettings } from './types';
import { speaker } from '../speech/tts';

export function useHwSettings() {
  const [s, setS] = useState<HwSettings>(DEFAULT_HW_SETTINGS);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    getHwSettings().then((x) => {
      setS(x);
      speaker.configure({ rate: x.speechRate, voiceURI: x.voiceURI });
      setReady(true);
    });
  }, []);
  const save = useCallback(async (patch: Partial<HwSettings>) => {
    setS((prev) => ({ ...prev, ...patch })); // meteen tonen; daarna de bewaarde (gecontroleerde) waarde
    const next = { ...(await getHwSettings()), ...patch };
    await saveHwSettings(next);
    const stored = await getHwSettings();
    setS(stored);
    speaker.configure({ rate: stored.speechRate, voiceURI: stored.voiceURI });
  }, []);
  return { settings: s, save, ready };
}
