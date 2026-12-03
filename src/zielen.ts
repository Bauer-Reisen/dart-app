// „Wohin zielen?“ – mit der eigenen Streuung tausende Würfe auf einer echten Scheibe durchrechnen.
// Modell: Normalwurf als Ellipse (aus allen Triple-/Doppel-/Bull-Zielen, Versatz je Ziel herausgerechnet)
// plus die eigenen Verreißer, so wie sie wirklich lagen (Richtung und Weite).
// Annahme: Im Schnitt triffst du die Stelle, auf die du zielst. Antippen ist nur auf ein paar mm genau.
import { points, zielLabel, type Ziel } from './board';
import { echterTreffer, zielPunkt } from './gegner';
import type { Dart } from './speicher';
import { streuung } from './streuung';

export const MIN_MODELL = 40; // getippte Darts (über alle Ziele)

export interface Modell {
  n: number;
  sx: number; sy: number; rho: number; // Normalwurf: ± zur Seite, ± in der Höhe, Schräglage
  anteil: number;                       // Verreißer-Anteil
  aus: [number, number][];              // Verreißer relativ zum eigenen Treffpunkt
}

/** Alle Ziele mit Triple, Doppel oder Bull, auf die geworfen wurde. */
function zieleIn(darts: Dart[]): Ziel[] {
  const m = new Map<string, Ziel>();
  for (const d of darts) if (d.p && !d.frei && d.ziel.ring !== 'S') m.set(zielLabel(d.ziel), d.ziel);
  return [...m.values()];
}

export function modell(darts: Dart[]): Modell | null {
  const normal: [number, number][] = [];
  const aus: [number, number][] = [];
  for (const z of zieleIn(darts)) {
    const s = streuung(darts, z);
    if (!s) continue;
    const f = s.kernRoh > 0 ? s.kern / s.kernRoh : 1; // Tipp-Unschärfe herausrechnen
    for (const p of s.normal) normal.push([(p[0] - s.mx) * f, (p[1] - s.my) * f]);
    for (const p of s.verreisser) aus.push([p[0] - s.mx, p[1] - s.my]);
  }
  const n = normal.length + aus.length;
  if (n < MIN_MODELL) return null;
  const k = normal.length;
  const vx = normal.reduce((s, p) => s + p[0] ** 2, 0) / k;
  const vy = normal.reduce((s, p) => s + p[1] ** 2, 0) / k;
  const cxy = normal.reduce((s, p) => s + p[0] * p[1], 0) / k;
  const sx = Math.sqrt(vx), sy = Math.sqrt(vy);
  return { n, sx, sy, rho: sx && sy ? cxy / (sx * sy) : 0, anteil: aus.length / n, aus };
}

/** Feste Stichprobe von Abweichungen (immer gleich, damit sich die Zahlen nicht bei jedem Öffnen ändern). */
export function proben(m: Modell, anzahl = 1500): [number, number][] {
  let seed = 12345;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const q = Math.sqrt(Math.max(0, 1 - m.rho ** 2));
  return Array.from({ length: anzahl }, () => {
    if (m.aus.length && r() < m.anteil) {
      const a = m.aus[Math.floor(r() * m.aus.length)];
      return [a[0] + g() * 2, a[1] + g() * 2] as [number, number];
    }
    const z1 = g(), z2 = g();
    return [m.sx * z1, m.sy * (m.rho * z1 + q * z2)] as [number, number];
  });
}

/** Durchschnittliche Punkte pro Dart, wenn man auf diese Stelle zielt. */
export function punkteBei(x: number, y: number, pr: [number, number][]): number {
  let s = 0;
  for (const [dx, dy] of pr) s += points(echterTreffer(x + dx, y + dy));
  return s / pr.length;
}

/** Wie oft trifft man das Feld, wenn man genau darauf zielt? */
export function quoteBei(z: Ziel, pr: [number, number][]): number {
  const [x, y] = zielPunkt(z);
  let t = 0;
  for (const [dx, dy] of pr) {
    const h = echterTreffer(x + dx, y + dy);
    if (z.seg === 25 ? h.ring === 'DB' : h.seg === z.seg && h.ring === z.ring) t++;
  }
  return t / pr.length;
}

export interface Empfehlung {
  triples: { seg: number; punkte: number }[]; // beste zuerst
  t20: number;
  bull: number;
  /** Etwas neben der Triple-Mitte zielen bringt mehr? (mm, x rechts, y unten) */
  feinschliff: { seg: number; dx: number; dy: number; punkte: number } | null;
  doppel: { seg: number; quote: number }[];   // beste zuerst, 25 = Bullseye
}

export function empfehlung(m: Modell): Empfehlung {
  const pr = proben(m);
  const triples = Array.from({ length: 20 }, (_, i) => {
    const seg = i + 1;
    const [x, y] = zielPunkt({ seg, ring: 'T' });
    return { seg, punkte: punkteBei(x, y, pr) };
  }).sort((a, b) => b.punkte - a.punkte);
  const t20 = triples.find((t) => t.seg === 20)!.punkte;
  // Feinschliff um das beste Triple: ±10 mm absuchen
  const beste = triples[0];
  const [bx, by] = zielPunkt({ seg: beste.seg, ring: 'T' });
  let fein: Empfehlung['feinschliff'] = null;
  for (let dx = -10; dx <= 10; dx += 2.5) for (let dy = -10; dy <= 10; dy += 2.5) {
    if (!dx && !dy) continue;
    const p = punkteBei(bx + dx, by + dy, pr);
    if (p > (fein?.punkte ?? beste.punkte) + 0.4) fein = { seg: beste.seg, dx, dy, punkte: p };
  }
  const doppel = [...Array.from({ length: 20 }, (_, i) => i + 1), 25]
    .map((seg) => ({ seg, quote: quoteBei(seg === 25 ? { seg: 25, ring: 'D' } : { seg, ring: 'D' }, pr) }))
    .sort((a, b) => b.quote - a.quote);
  return { triples, t20, bull: punkteBei(0, 0, pr), feinschliff: fein, doppel };
}

const ein = (x: number) => x.toFixed(1).replace('.', ',');
const pz = (x: number) => `${Math.round(x * 100)} %`;

/** Kurzer Text zum Feinschliff, z. B. „5 mm weiter links und 3 mm tiefer“. */
export function feinText(f: NonNullable<Empfehlung['feinschliff']>): string {
  const t: string[] = [];
  if (Math.abs(f.dx) >= 2.5) t.push(`${Math.round(Math.abs(f.dx))} mm weiter ${f.dx < 0 ? 'links' : 'rechts'}`);
  if (Math.abs(f.dy) >= 2.5) t.push(`${Math.round(Math.abs(f.dy))} mm ${f.dy < 0 ? 'höher' : 'tiefer'}`);
  return t.join(' und ');
}

export function fazit(e: Empfehlung): string {
  const b = e.triples[0];
  if (b.seg === 20 || b.punkte - e.t20 < 0.5) {
    return `T20 ist für dich richtig: im Schnitt ${ein(e.t20)} Punkte pro Dart, das ist ein Average von etwa ${ein(e.t20 * 3)}.`;
  }
  return `Für dich lohnt sich T${b.seg} statt T20: ${ein(b.punkte)} statt ${ein(e.t20)} Punkte pro Dart – etwa ${ein((b.punkte - e.t20) * 3)} Punkte mehr pro Aufnahme.`;
}

export { pz as prozent, ein as komma };
