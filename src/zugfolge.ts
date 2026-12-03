// Wer ist bei welcher Aufnahme dran? Reihum ab dem Starter – Spieler, die rausgenommen wurden, werden übersprungen.
// raus = { Spieler-Nr: ab Aufnahme k } (für ein Leg). Frühere Aufnahmen bleiben, wie sie waren.

export type Raus = Record<number, number> | undefined;

/** Spieler für die Aufnahmen 0 … laenge (der letzte Eintrag ist der Spieler, der jetzt dran ist). */
export function folge(starter: number, n: number, laenge: number, raus?: Raus): number[] {
  const aus: number[] = [];
  let p = starter % n;
  const draussen = (i: number, k: number) => raus?.[i] !== undefined && raus[i] <= k;
  for (let k = 0; k <= laenge; k++) {
    let schritte = 0;
    while (draussen(p, k) && schritte < n) { p = (p + 1) % n; schritte++; }
    aus.push(p);
    p = (p + 1) % n;
  }
  return aus;
}

/** Wer im nächsten Leg anfängt: der Nächste nach dem bisherigen Starter, der noch mitspielt. */
export function naechsterStarter(starter: number, n: number, raus: number[] = []): number {
  for (let j = 1; j <= n; j++) {
    const p = (starter + j) % n;
    if (!raus.includes(p)) return p;
  }
  return (starter + 1) % n;
}

/** Für ein neues Leg: alle, die im Spiel raus sind, sind von Anfang an raus. */
export function rausFuersLeg(raus: number[] = []): Raus {
  return raus.length ? Object.fromEntries(raus.map((i) => [i, 0])) : undefined;
}
