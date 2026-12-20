// Momentopnames één voor één, met een korte pauze ertussen: zo blijft de pagina
// reageren als er veel avatars tegelijk getekend worden (vergelijkingspagina,
// profielkeuze, lijsten). Taken van verdwenen onderdelen worden overgeslagen.
let chain: Promise<unknown> = Promise.resolve();

export function enqueueSnapshot<T>(job: () => T): Promise<T> {
  const p = chain.then(() => new Promise<void>((r) => setTimeout(r, 0))).then(job);
  chain = p.catch(() => undefined);
  return p;
}
