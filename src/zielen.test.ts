import { describe, expect, it } from 'vitest';
import { empfehlung, fazit, punkteBei, proben, type Modell } from './zielen';
import { zielPunkt } from './gegner';

const rund = (s: number, anteil = 0, aus: [number, number][] = []): Modell => ({ n: 100, sx: s, sy: s, rho: 0, anteil, aus });

describe('Wohin zielen', () => {
  it('sehr enge Streuung: T20 ist am besten, fast 60 Punkte', () => {
    const e = empfehlung(rund(1.5));
    expect(e.triples[0].seg).toBe(20);
    expect(e.t20).toBeGreaterThan(55);
    expect(fazit(e)).toContain('T20 ist für dich richtig');
  });

  it('weite Streuung: T19 (links unten) schlägt T20', () => {
    const e = empfehlung(rund(25));
    expect(e.triples[0].seg).not.toBe(20);
    expect(e.triples.findIndex((t) => t.seg === 19)).toBeLessThan(e.triples.findIndex((t) => t.seg === 20));
  });

  it('Streuung in die Höhe: seitliche Doppel (D6, D11) sind leichter als D20/D3', () => {
    const e = empfehlung({ n: 100, sx: 3, sy: 12, rho: 0, anteil: 0, aus: [] });
    const q = (s: number) => e.doppel.find((d) => d.seg === s)!.quote;
    expect(q(6)).toBeGreaterThan(q(20) * 1.5);
    expect(q(11)).toBeGreaterThan(q(3) * 1.5);
  });

  it('Verreißer kosten Punkte', () => {
    const [x, y] = zielPunkt({ seg: 20, ring: 'T' });
    const ohne = punkteBei(x, y, proben(rund(5)));
    const mit = punkteBei(x, y, proben(rund(5, 0.2, [[-25, 25], [-30, 20], [-20, 30]])));
    expect(mit).toBeLessThan(ohne - 3);
  });
});
