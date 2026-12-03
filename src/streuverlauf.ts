// Verlauf der Streuung über die Wochen (in mm): Wie groß ist der Normalwurf, wie oft kommen Verreißer?
// Alle Triple-/Doppel-/Bull-Ziele zusammen: je Woche und Ziel wird der eigene Treffpunkt herausgerechnet,
// die Verreißer-Grenze kommt aus der Analyse über die ganze Zeit (damit Wochen vergleichbar sind).
import { zielLabel, type Ziel } from './board';
import { zielPunkt } from './gegner';
import type { Dart } from './speicher';
import { streuung } from './streuung';

export const MIN_WOCHE = 30; // getippte Darts pro Woche

export interface Woche { start: number; n: number; kern: number; anteil: number }

/** Montag 0 Uhr der Woche. */
export function wochenStart(t: number): number {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

export function streuVerlauf(darts: Dart[]): Woche[] {
  const ziele = new Map<string, Ziel>();
  for (const d of darts) if (d.p && !d.frei && d.ziel.ring !== 'S' && d.hit.ring !== 'BOUNCE') ziele.set(zielLabel(d.ziel), d.ziel);
  const wochen = new Map<number, { abst: number[]; aus: number }>();
  for (const z of ziele.values()) {
    const s = streuung(darts, z);
    if (!s) continue;
    const [zx, zy] = zielPunkt(z);
    const gruppen = new Map<number, [number, number][]>();
    for (const d of darts) {
      if (!d.p || d.frei || d.hit.ring === 'BOUNCE' || zielLabel(d.ziel) !== zielLabel(z)) continue;
      const w = wochenStart(d.t);
      const g = gruppen.get(w) ?? [];
      g.push([d.p[0] - zx, d.p[1] - zy]);
      gruppen.set(w, g);
    }
    for (const [w, pkt] of gruppen) {
      if (pkt.length < 5) continue;
      // Treffpunkt dieser Woche: Mittel der Darts, die nach der Gesamt-Analyse normal wären
      const nah = pkt.filter((p) => Math.hypot(p[0] - s.mx, p[1] - s.my) <= s.grenze);
      if (!nah.length) continue;
      const cx = nah.reduce((a, p) => a + p[0], 0) / nah.length;
      const cy = nah.reduce((a, p) => a + p[1], 0) / nah.length;
      const e = wochen.get(w) ?? { abst: [], aus: 0 };
      for (const p of pkt) {
        const r = Math.hypot(p[0] - cx, p[1] - cy);
        if (r <= s.grenze) e.abst.push(r); else e.aus++;
      }
      wochen.set(w, e);
    }
  }
  return [...wochen]
    .map(([start, e]) => {
      const n = e.abst.length + e.aus;
      const sort = [...e.abst].sort((a, b) => a - b);
      return { start, n, kern: sort[Math.min(sort.length - 1, Math.floor((2 / 3) * sort.length))] ?? 0, anteil: n ? e.aus / n : 0 };
    })
    .filter((w) => w.n >= MIN_WOCHE)
    .sort((a, b) => a.start - b.start);
}

/** Ein Satz zur Entwicklung: erste zwei gegen letzte zwei Wochen. Unter 2 mm gilt als „gleich“ (Tipp-Genauigkeit). */
export function verlaufText(w: Woche[]): string | null {
  if (w.length < 3) return null;
  const k = Math.min(2, Math.floor(w.length / 2));
  const mittel = (l: Woche[], f: (x: Woche) => number) => l.reduce((s, x) => s + f(x) * x.n, 0) / l.reduce((s, x) => s + x.n, 0);
  const vorher = w.slice(0, k), jetzt = w.slice(-k);
  const kv = mittel(vorher, (x) => x.kern), kj = mittel(jetzt, (x) => x.kern);
  const av = mittel(vorher, (x) => x.anteil), aj = mittel(jetzt, (x) => x.anteil);
  const teile: string[] = [];
  teile.push(kj <= kv - 2 ? `Dein Normalwurf ist enger geworden: von ${Math.round(kv)} auf ${Math.round(kj)} mm.`
    : kj >= kv + 2 ? `Dein Normalwurf ist weiter geworden: von ${Math.round(kv)} auf ${Math.round(kj)} mm.`
      : `Dein Normalwurf ist etwa gleich geblieben (um ${Math.round(kj)} mm).`);
  if (aj <= av - 0.04) teile.push(`Verreißer seltener: ${Math.round(av * 100)} % → ${Math.round(aj * 100)} %.`);
  else if (aj >= av + 0.04) teile.push(`Verreißer häufiger: ${Math.round(av * 100)} % → ${Math.round(aj * 100)} %.`);
  return teile.join(' ');
}
