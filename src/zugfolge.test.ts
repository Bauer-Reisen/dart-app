import { describe, expect, it } from 'vitest';
import { cricketStand } from './cricket';
import { legStand } from './x01';
import { folge, naechsterStarter, rausFuersLeg } from './zugfolge';

describe('Spieler rausnehmen', () => {
  it('Reihenfolge überspringt den Spieler ab dem Rausnehmen', () => {
    expect(folge(0, 3, 6)).toEqual([0, 1, 2, 0, 1, 2, 0]);
    // S2 (Nr. 1) geht nach 4 Aufnahmen: 0 1 2 0 | dann 2 0 2 …
    expect(folge(0, 3, 7, { 1: 4 })).toEqual([0, 1, 2, 0, 2, 0, 2, 0]);
    // rausgenommen, während er dran ist
    expect(folge(0, 3, 3, { 1: 1 })).toEqual([0, 2, 0, 2]);
  });

  it('501: Rest bleibt, die anderen spielen weiter', () => {
    const t = (p: number) => ({ hits: [{ seg: 20, ring: 'T' as const }, { seg: 20, ring: 'SI' as const }].slice(0, 1).map((h) => ({ ...h, seg: p })) });
    const auf = [t(20), t(19), t(18), t(20), t(20)]; // Aufnahme 3 und 4 ohne S2 (Nr. 1)
    const st = legStand(3, 0, { start: 501, doubleOut: true }, auf, { 1: 3 });
    expect(st.rest).toEqual([501 - 120, 501 - 57, 501 - 54 - 60]);
    expect(st.amZug).toBe(0);
  });

  it('Cricket: Rausgenommener zählt beim Gewinnen nicht', () => {
    const zu = { hits: [20, 19, 18].map((seg) => ({ seg, ring: 'T' as const })) };
    const rest = { hits: [17, 16, 15].map((seg) => ({ seg, ring: 'T' as const })) };
    const bull = { hits: [{ seg: 25, ring: 'DB' as const }, { seg: 25, ring: 'SB' as const }] };
    const leer = { hits: [] };
    // S2 macht erst viele Punkte (bleibt aber nie zu), dann raus; S1 schließt alles, liegt aber hinten
    const punkteS2 = { hits: [20, 20, 20].map((seg) => ({ seg, ring: 'T' as const })) };
    const auf = [leer, punkteS2, zu, rest, bull]; // S2 nach 2 Aufnahmen raus, S1 wirft allein weiter
    expect(cricketStand(2, 0, auf.slice(0, 2)).punkte[1]).toBe(120);
    expect(cricketStand(2, 0, auf.slice(0, 2)).gewinner).toBeNull();
    const st = cricketStand(2, 0, auf, 'bekommen', { 1: 2 });
    expect(st.gewinner).toBe(0);
  });

  it('nächstes Leg', () => {
    expect(naechsterStarter(0, 3, [1])).toBe(2);
    expect(rausFuersLeg([1])).toEqual({ 1: 0 });
    expect(rausFuersLeg([])).toBeUndefined();
  });
});
