import { describe, expect, it } from 'vitest';
import { dauerMinuten, ergebnisEintragen, istFertig, koRunden, podest, reihenfolge, rundenName, spaeterSpielen, tabelle, turnierAnlegen, type Turnier } from './turnier';

const namen = (n: number) => Array.from({ length: n }, (_, i) => `S${i + 1}`);
let seed = 1;
const zufall = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const neu = (art: 'liga' | 'ko', n: number) => turnierAnlegen({ art, spieler: namen(n), start: 501, doubleOut: true, legsZiel: 2 }, zufall);

/** Spielt das Turnier in der vorgeschlagenen Reihenfolge durch; der kleinere Index gewinnt 2:1. */
function durchspielen(t: Turnier, pruef?: (vorher: number[], jetzt: number[]) => void): Turnier {
  let letzte: number[] = [];
  for (let k = 0; k < 200; k++) {
    const p = reihenfolge(t)[0];
    if (!p) break;
    const jetzt = [p.a!, p.b!];
    pruef?.(letzte, jetzt);
    letzte = jetzt;
    t = ergebnisEintragen(t, p.id, p.a! < p.b! ? [2, 1] : [1, 2], []);
  }
  return t;
}

describe('Jeder gegen jeden', () => {
  for (const n of [3, 4, 5, 6]) {
    it(`${n} Spieler: jeder genau einmal gegen jeden`, () => {
      const t = neu('liga', n);
      expect(t.partien.length).toBe((n * (n - 1)) / 2);
      const paare = new Set(t.partien.map((p) => [p.a, p.b].sort().join('-')));
      expect(paare.size).toBe(t.partien.length);
    });
  }

  it('niemand spielt zweimal hintereinander (ab 4 Spielern)', () => {
    for (const n of [4, 5, 6]) {
      let doppelt = 0;
      const t = durchspielen(neu('liga', n), (v, j) => { if (j.some((x) => v.includes(x))) doppelt++; });
      expect(istFertig(t)).toBe(true);
      expect(doppelt).toBe(n === 4 ? 2 : 0); // bei 4 Spielern geht es nicht ganz ohne
    }
  });

  it('Tabelle: Siege zuerst, S1 gewinnt alles', () => {
    const t = durchspielen(neu('liga', 5));
    const tab = tabelle(t, []);
    expect(tab[0].i).toBe(0);
    expect(tab[0].siege).toBe(4);
    expect(tab.map((z) => z.i)).toEqual([0, 1, 2, 3, 4]);
    expect(podest(t, []).map((p) => p.i)).toEqual([0, 1, 2]);
  });

  it('„Später spielen“ schiebt die Partie nach hinten', () => {
    let t = neu('liga', 6);
    const erste = reihenfolge(t)[0];
    t = spaeterSpielen(t, erste.id);
    const r = reihenfolge(t);
    expect(r[0].id).not.toBe(erste.id);
    expect(r[r.length - 1].id).toBe(erste.id);
  });
});

describe('K.o.-System', () => {
  for (const n of [3, 5, 7, 8, 9, 12, 16]) {
    it(`${n} Spieler: Freilose, Baum und Sieger`, () => {
      let t = neu('ko', n);
      const R = koRunden(t);
      const frei = t.partien.filter((p) => p.runde === 0 && p.b === null);
      expect(frei.length).toBe(2 ** R - n);
      t = durchspielen(t);
      expect(istFertig(t)).toBe(true);
      const echte = t.partien.filter((p) => p.b !== null);
      expect(echte.length).toBe(n - 1);
      const p = podest(t, []);
      expect(p[0]).toEqual({ platz: 1, i: 0 }); // kleinster Index gewinnt immer
      expect(rundenName(t, R - 1)).toBe('Finale');
    });
  }

  it('Freilos-Spieler treffen sich nicht gleich in Runde 2 (bei 6 von 8)', () => {
    const t = neu('ko', 6);
    const frei = t.partien.filter((p) => p.runde === 0 && p.b === null).map((p) => p.pos);
    expect(frei.length).toBe(2);
    expect(Math.floor(frei[0] / 2)).not.toBe(Math.floor(frei[1] / 2));
  });
});

it('Dauer-Schätzung', () => {
  expect(dauerMinuten('liga', 4, 1)).toBe(40);
  expect(dauerMinuten('ko', 8, 2)).toBeGreaterThan(dauerMinuten('ko', 8, 1));
});
