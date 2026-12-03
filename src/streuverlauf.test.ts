import { describe, expect, it } from 'vitest';
import type { Ziel } from './board';
import { zielPunkt } from './gegner';
import type { Dart } from './speicher';
import { streuVerlauf, verlaufText, wochenStart } from './streuverlauf';

const T20: Ziel = { seg: 20, ring: 'T' };
const [zx, zy] = zielPunkt(T20);
let seed = 11;
const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const MONTAG = new Date(2026, 9, 5, 18).getTime(); // Montag

/** Woche w: 60 Darts mit Streuung s und Verreißer-Anteil a. */
function woche(w: number, s: number, a: number): Dart[] {
  return Array.from({ length: 60 }, (_, i) => {
    const aus = i % Math.round(1 / Math.max(a, 0.001)) === 0 && a > 0;
    const p: [number, number] = aus ? [zx - 30, zy + 25] : [zx + s * g(), zy + s * g()];
    return { hit: { seg: 20, ring: 'T' }, ziel: T20, t: MONTAG + w * 7 * 864e5 + i * 20000, p };
  });
}

describe('Verlauf der Streuung', () => {
  it('Wochenbeginn ist Montag', () => {
    expect(new Date(wochenStart(MONTAG + 3 * 864e5)).getDay()).toBe(1);
  });

  it('wird enger, Verreißer seltener', () => {
    const d = [...woche(0, 9, 0.2), ...woche(1, 8, 0.2), ...woche(2, 6, 0.05), ...woche(3, 5, 0)];
    const w = streuVerlauf(d);
    expect(w.length).toBe(4);
    expect(w[0].kern).toBeGreaterThan(w[3].kern + 3);
    expect(w[0].anteil).toBeGreaterThan(0.12);
    const t = verlaufText(w)!;
    expect(t).toContain('enger geworden');
    expect(t).toContain('Verreißer seltener');
  });

  it('gleich bleibend', () => {
    const w = streuVerlauf([...woche(0, 6, 0), ...woche(1, 6, 0), ...woche(2, 6, 0)]);
    expect(verlaufText(w)).toContain('etwa gleich geblieben');
  });
});
