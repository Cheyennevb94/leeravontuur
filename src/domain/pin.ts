// Ouderpincode met PBKDF2 (WebCrypto). Let op: dit is LOKALE beveiliging.
// Iemand met toegang tot het toestel en de ontwikkelaarstools kan de lokale
// gegevens altijd lezen of wissen. De pincode houdt kinderen weg van de
// ouderomgeving; het is geen bescherming tegen een technisch onderlegde
// volwassene. Dit wordt ook in de app uitgelegd.

export const PIN_ITERATIONS = 150_000;
export const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 5;

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array(hex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin) && !/^(\d)\1+$/.test(pin) && !['1234', '12345', '123456', '4321', '0000'].includes(pin);
}

export async function hashPin(pin: string, saltHex?: string, iterations = PIN_ITERATIONS): Promise<{ hash: string; salt: string; iterations: number }> {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return { hash: toHex(bits), salt: toHex(salt.buffer as ArrayBuffer), iterations };
}

export async function verifyPin(pin: string, hash: string, salt: string, iterations: number): Promise<boolean> {
  const h = await hashPin(pin, salt, iterations);
  // constante-tijd vergelijking
  if (h.hash.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= h.hash.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}
