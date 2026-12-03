import { describe, expect, it } from 'vitest';
import type { Ziel } from './board';
import { zielPunkt } from './gegner';
import type { Dart } from './speicher';
import { inBesuche, streuSaetze, streuung } from './streuung';

const T20: Ziel = { seg: 20, ring: 'T' };
const [zx, zy] = zielPunkt(T20);
let seed = 7;
const zufall = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => Math.sqrt(-2 * Math.log(zufall() + 1e-12)) * Math.cos(2 * Math.PI * zufall());

/** Aufnahmen zu je 3 Darts; mitte() = Versatz der Aufnahme, wurf() = Abweichung je Dart (relativ zur Zielmitte). */
function werfen(aufnahmen: number, mitte: () => [number, number], wurf: () => [number, number]): Dart[] {
  const aus: Dart[] = [];
  let t = 0;
  for (let a = 0; a < aufnahmen; a++) {
    const [ax, ay] = mitte();
    t += 30000;
    for (let k = 0; k < 3; k++) {
      const [x, y] = wurf();
      aus.push({ hit: { seg: 20, ring: 'T' }, ziel: T20, t: t + k * 1200, p: [zx + ax + x, zy + ay + y] });
    }
  }
  return aus;
}
const fest = (): [number, number] => [0, 0];
const rund = (s: number) => (): [number, number] => [s * gauss(), s * gauss()];

describe('Streuung genauer', () => {
  it('Aufnahmen werden aus den Tipp-Zeiten erkannt', () => {
    const d = werfen(5, fest, rund(3));
    expect(inBesuche(d).map((b) => b.length)).toEqual([3, 3, 3, 3, 3]);
  });

  it('gleichmäßig rund: kaum Verreißer, Form rund, Kern passt', () => {
    const s = streuung(werfen(60, fest, rund(5)), T20)!;
    expect(s.anteil).toBeLessThan(0.06);
    expect(s.form.art).toBe('rund');
    expect(s.kernRoh).toBeGreaterThan(5.5);
    expect(s.kernRoh).toBeLessThan(9.5); // ohne simulierte Tipp-Unschärfe: theoretisch 1,48 × 5 = 7,4 mm
    expect(streuSaetze(s)[1].text).toContain('Kaum welche');
  });

  it('enger Normalwurf + Verreißer nach links unten', () => {
    let k = 0;
    const s = streuung(werfen(60, fest, () => (++k % 7 === 0 ? [-22 - 5 * zufall(), 22 + 5 * zufall()] : [4 * gauss(), 4 * gauss()])), T20)!;
    expect(s.anteil).toBeGreaterThan(0.1);
    expect(s.anteil).toBeLessThan(0.2);
    expect(s.richtung).toBe('links unten');
    expect(s.kern).toBeLessThan(8); // die Verreißer blähen den Normalwurf nicht auf
    expect(Math.hypot(s.mx, s.my)).toBeLessThan(2.5);
    expect(streuSaetze(s)[1].text).toMatch(/etwa jeder [67]. Dart/);
  });

  it('Form: Höhe, Seite, schräg', () => {
    expect(streuung(werfen(50, fest, () => [3 * gauss(), 9 * gauss()]), T20)!.form.art).toBe('hoehe');
    expect(streuung(werfen(50, fest, () => [9 * gauss(), 3 * gauss()]), T20)!.form.art).toBe('seite');
    const fallend = () => { const a = 8 * gauss(), b = 2 * gauss(); return [(a + b) / Math.SQRT2, (a - b) / Math.SQRT2] as [number, number]; };
    expect(streuung(werfen(50, fest, fallend), T20)!.form.art).toBe('schraeg-fallend');
  });

  it('Wurf oder Hinstellen', () => {
    const wandert = streuung(werfen(40, rund(7), rund(2)), T20)!;
    expect(wandert.herkunft?.art).toBe('hinstellen');
    const wurf = streuung(werfen(40, fest, rund(6)), T20)!;
    expect(wurf.herkunft?.art).toBe('wurf');
    expect(streuSaetze(wurf)[3].text).toContain('im Wurf selbst');
  });

  it('zu wenig Darts oder Single-Ziel: keine Analyse', () => {
    expect(streuung(werfen(5, fest, rund(5)), T20)).toBeNull();
    expect(streuung(werfen(30, fest, rund(5)), { seg: 20, ring: 'S' })).toBeNull();
  });
});

describe('Tipp-Unschärfe', () => {
  it('wird aus dem Kern herausgerechnet', async () => {
    const { tippUnschaerfe } = await import('./board');
    // echte Streuung ± 8 mm, dazu ein Finger, der je nach Ring ungenau tippt
    const echt = werfen(80, fest, rund(8));
    const getippt = echt.map((d) => {
      const [x, y] = d.p!;
      const u = tippUnschaerfe(x, y), l = Math.hypot(x, y);
      const a = u.r * gauss(), b = u.t * gauss();
      return { ...d, p: [x + (a * x - b * y) / l, y + (a * y + b * x) / l] as [number, number] };
    });
    const s = streuung(getippt, T20)!;
    expect(s.kernRoh).toBeGreaterThan(s.kern);
    expect(s.kern).toBeGreaterThan(1.48 * 8 * 0.8);
    expect(s.kern).toBeLessThan(1.48 * 8 * 1.2);
    expect(s.tipp).toBeGreaterThan(2);
  });
  it('im Triple kaum, im inneren Single deutlich', async () => {
    const { tippUnschaerfe } = await import('./board');
    expect(tippUnschaerfe(0, -103).r).toBeLessThan(1.2);
    expect(tippUnschaerfe(0, -60).r).toBeGreaterThan(4.5);
  });
});
