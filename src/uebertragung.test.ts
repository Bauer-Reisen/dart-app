import { describe, expect, it } from 'vitest';
import type { Aufnahme } from './speicher';
import { ausDatei, alsDatei, dekodieren, einsammeln, kodieren, paketBauen, teilen, vollstaendig, zusammenfuehren, zusammensetzen, type Sammlung } from './uebertragung';

let t = 1_700_000_000_000;
const auf = (spieler: string | undefined, extra: Partial<Aufnahme> = {}): Aufnahme => {
  const start = (t += 20000);
  return {
    darts: [0, 1, 2].map((k) => ({ hit: { seg: 20, ring: k ? 'SI' : 'T' }, ziel: { seg: 20, ring: 'T' }, t: start + k * 1500, p: [1.5 * k, -103 + k] })),
    start, ende: start + 3000, modus: 'training', spieler, ...extra,
  } as Aufnahme;
};

describe('Würfe übertragen', () => {
  const alle: Aufnahme[] = [
    auf('S1'), auf('S2'), auf('S1', { modus: 'x01', legId: 'L1', restVorher: 501 }), auf('S2', { modus: 'x01', legId: 'L1', restVorher: 501 }),
    auf('S1', { bot: true }), auf(undefined),
  ];

  it('nur die Würfe des Spielers, Gruppen-Würfe markiert', () => {
    const p = paketBauen(alle, 'S1');
    expect(p.aufnahmen.length).toBe(2);
    expect(p.aufnahmen.every((a) => a.spieler === undefined)).toBe(true);
    expect(p.aufnahmen[1].gruppe).toBe(true);
    expect(p.aufnahmen[0].gruppe).toBeUndefined();
    expect(paketBauen(alle, 'S1', alle[2].start).aufnahmen.length).toBe(1);
  });

  it('hin und zurück über QR-Teile, in beliebiger Reihenfolge', async () => {
    const viele = Array.from({ length: 120 }, () => auf('S1'));
    const p = paketBauen(viele, 'S1');
    const teile = teilen(await kodieren(p), 'abc', 300);
    expect(teile.length).toBeGreaterThan(1);
    let s: Sammlung | null = null;
    for (const code of [...teile].reverse().concat(teile)) s = einsammeln(s, code)!.s;
    expect(vollstaendig(s!)).toBe(true);
    const zurueck = await dekodieren(zusammensetzen(s!));
    expect(zurueck.name).toBe('S1');
    expect(zurueck.aufnahmen).toEqual(p.aufnahmen);
  });

  it('fremde QR-Codes werden ignoriert, neues Paket fängt neu an', () => {
    expect(einsammeln(null, 'https://example.org')).toBeNull();
    const a = einsammeln(null, 'DART1|x|0|3|aa')!;
    expect(einsammeln(a.s, 'DART1|x|0|3|aa')!.art).toBe('schon');
    const b = einsammeln(a.s, 'DART1|y|1|2|bb')!;
    expect(b.art).toBe('fremd');
    expect(b.s.teile).toEqual([null, 'bb']);
  });

  it('übernehmen: Zuordnung und keine Doppelten', () => {
    const p = paketBauen(alle, 'S1');
    const handy: Aufnahme[] = [auf(undefined)];
    const r1 = zusammenfuehren(handy, p, 'Ich');
    expect(r1.neu).toBe(2);
    expect(r1.liste.every((a) => a.spieler === undefined)).toBe(true);
    const r2 = zusammenfuehren(r1.liste, p, 'Ich');
    expect(r2.neu).toBe(0);
    expect(r2.doppelt).toBe(2);
    expect(zusammenfuehren(handy, p, 'S3').liste.filter((a) => a.spieler === 'S3').length).toBe(2);
  });

  it('als Datei', async () => {
    const p = paketBauen(alle, 'S2');
    const f = await alsDatei(p);
    const zurueck = await ausDatei(await f.text());
    expect(zurueck?.aufnahmen.length).toBe(2);
    expect(await ausDatei('{"schemaVersion":1,"aufnahmen":[]}')).toBeNull();
  });
});
