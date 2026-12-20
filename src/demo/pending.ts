// Rondleiding → demomenu: welke demo meteen openen. Enkel in het geheugen (geen opslag).
let pending: string | null = null;
export function openDemoNext(id: string) { pending = id; }
export function takePendingDemo(): string | null { const p = pending; pending = null; return p; }
