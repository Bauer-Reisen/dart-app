// Turnier an einem Board: Jeder gegen jeden oder K.o.-System. Paarungen macht die App, Ergebnisse kommen aus dem 501-Spiel.
import type { Aufnahme } from './speicher';
import { auswerten, average } from './x01';

export type TurnierArt = 'liga' | 'ko';
export const MIN_TURNIER = 3;
export const MAX_TURNIER = 16;
/** Ab so vielen Spielern schlägt die App K.o. vor (Jeder gegen jeden dauert sonst zu lange). */
export const KO_AB = 7;
const MIN_PRO_LEG = 7; // grobe Schätzung für Hobby-Spieler an einem Board

export interface Partie {
  id: string;
  runde: number;          // Jeder gegen jeden: Spieltag · K.o.: Runde (0 = erste)
  pos: number;            // K.o.: Platz im Baum innerhalb der Runde
  a: number | null;       // Spieler-Index (null = steht noch nicht fest)
  b: number | null;       // null in Runde 0 bei K.o. = Freilos
  sieger: number | null;
  legs?: [number, number];
  legIds?: string[];
  spaeter?: number;       // „Später spielen“: nach hinten geschoben (Zeitpunkt)
  um?: number;            // wann das Ergebnis eingetragen wurde
}

export interface Turnier {
  id: string;
  art: TurnierArt;
  spieler: string[];
  start: number;
  doubleOut: boolean;
  legsZiel: number; // wer zuerst so viele Legs hat, gewinnt die Partie
  partien: Partie[];
  erstellt: number;
}

let zaehler = 0;
const pid = () => Date.now().toString(36) + (zaehler++).toString(36) + Math.random().toString(36).slice(2, 5);

function mischen<T>(x: T[], zufall: () => number): T[] {
  const a = [...x];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Jeder gegen jeden (Kreis-Verfahren): n−1 Spieltage (bei ungerader Zahl n), jeder spielt einmal gegen jeden. */
function jederGegenJeden(n: number, zufall: () => number): Partie[] {
  const ids: (number | null)[] = mischen(Array.from({ length: n }, (_, i) => i), zufall);
  if (ids.length % 2) ids.push(null); // spielfrei
  const m = ids.length;
  const out: Partie[] = [];
  let rot = [...ids];
  for (let r = 0; r < m - 1; r++) {
    for (let k = 0; k < m / 2; k++) {
      let a = rot[k]; let b = rot[m - 1 - k];
      if (a === null || b === null) continue;
      if ((r + k) % 2) [a, b] = [b, a]; // Anwurf abwechseln
      out.push({ id: pid(), runde: r, pos: k, a, b, sieger: null });
    }
    rot = [rot[0], rot[m - 1], ...rot.slice(1, m - 1)];
  }
  return out;
}

/** K.o.: auf die nächste Zweierpotenz auffüllen, die übrigen bekommen ein Freilos (gleich weiter). */
function koErsteRunde(n: number, zufall: () => number): Partie[] {
  const groesse = 2 ** Math.ceil(Math.log2(n));
  const frei = groesse - n;
  const sp = mischen(Array.from({ length: n }, (_, i) => i), zufall);
  const plaetze = groesse / 2;
  // Freilose gleichmäßig über den Baum verteilen (jedes zweite Feld), damit sich Freilos-Spieler nicht gleich treffen
  const reihe = [...Array.from({ length: plaetze }, (_, k) => k).filter((k) => k % 2 === 0),
    ...Array.from({ length: plaetze }, (_, k) => plaetze - 1 - k).filter((k) => k % 2 === 1)];
  const freiPos = new Set(reihe.slice(0, frei));
  const out: Partie[] = [];
  let j = 0;
  for (let pos = 0; pos < plaetze; pos++) {
    if (freiPos.has(pos)) { const a = sp[j++]; out.push({ id: pid(), runde: 0, pos, a, b: null, sieger: a }); }
    else { out.push({ id: pid(), runde: 0, pos, a: sp[j++], b: sp[j++], sieger: null }); }
  }
  return out;
}

export function turnierAnlegen(o: { art: TurnierArt; spieler: string[]; start: number; doubleOut: boolean; legsZiel: number }, zufall: () => number = Math.random): Turnier {
  const n = o.spieler.length;
  const partien = o.art === 'liga' ? jederGegenJeden(n, zufall) : koErsteRunde(n, zufall);
  return koWeiter({ id: pid(), ...o, partien, erstellt: Date.now() });
}

export const koRunden = (t: Turnier) => Math.ceil(Math.log2(t.spieler.length));

/** K.o.: nächste Runde anlegen bzw. Spieler eintragen, sobald die Sieger feststehen. */
function koWeiter(t: Turnier): Turnier {
  if (t.art !== 'ko') return t;
  const partien = [...t.partien];
  const R = koRunden(t);
  for (let r = 1; r < R; r++) {
    const vorher = partien.filter((p) => p.runde === r - 1);
    for (let pos = 0; pos < vorher.length / 2; pos++) {
      const f1 = vorher.find((p) => p.pos === pos * 2); const f2 = vorher.find((p) => p.pos === pos * 2 + 1);
      const a = f1?.sieger ?? null; const b = f2?.sieger ?? null;
      const i = partien.findIndex((p) => p.runde === r && p.pos === pos);
      if (i < 0) partien.push({ id: pid(), runde: r, pos, a, b, sieger: null });
      else if (partien[i].sieger === null) partien[i] = { ...partien[i], a, b };
    }
  }
  return { ...t, partien };
}

const spielbar = (p: Partie) => p.sieger === null && p.a !== null && p.b !== null;

/** Reihenfolge der offenen Partien: niemand zweimal hintereinander, „später“ ans Ende. */
export function reihenfolge(t: Turnier): Partie[] {
  const offen = t.partien.filter(spielbar)
    .sort((x, y) => (x.spaeter ?? 0) - (y.spaeter ?? 0) || x.runde - y.runde || x.pos - y.pos);
  let letzte = zuletztGespielt(t);
  const out: Partie[] = [];
  const rest = [...offen];
  while (rest.length) {
    const frei = (p: Partie) => !letzte || (p.a !== letzte.a && p.a !== letzte.b && p.b !== letzte.a && p.b !== letzte.b);
    // „später“ geschobene nur nehmen, wenn sonst nichts geht
    // wer noch viele Partien vor sich hat, kommt eher dran – sonst stauen sich am Ende die Partien derselben Spieler
    const offenVon = (x: number | null) => rest.filter((q) => q.a === x || q.b === x).length;
    const wert = (p: Partie) => offenVon(p.a) + offenVon(p.b);
    const beste = (ok: (p: Partie) => boolean) => {
      let k = -1;
      rest.forEach((p, j) => { if (ok(p) && (k < 0 || wert(p) > wert(rest[k]))) k = j; });
      return k;
    };
    const kandidat = [beste((p) => frei(p) && !p.spaeter), beste(frei), beste((p) => !p.spaeter)].find((k) => k >= 0);
    const i = kandidat ?? 0;
    const p = rest.splice(i, 1)[0];
    out.push(p);
    letzte = p;
  }
  return out;
}

function zuletztGespielt(t: Turnier): Partie | null {
  const fertig = t.partien.filter((p) => p.um);
  return fertig.length ? fertig.reduce((x, y) => (x.um! >= y.um! ? x : y)) : null;
}

export function ergebnisEintragen(t: Turnier, partieId: string, legs: [number, number], legIds: string[]): Turnier {
  const sieger = (p: Partie) => (legs[0] > legs[1] ? p.a : p.b);
  const partien = t.partien.map((p) => (p.id === partieId ? { ...p, legs, legIds, sieger: sieger(p), spaeter: undefined, um: Date.now() + (zaehler++) / 1000 } : p));
  return koWeiter({ ...t, partien });
}

export function spaeterSpielen(t: Turnier, partieId: string): Turnier {
  return { ...t, partien: t.partien.map((p) => (p.id === partieId ? { ...p, spaeter: Date.now() + (zaehler++) / 1000 } : p)) };
}

export function istFertig(t: Turnier): boolean {
  return t.partien.length > 0 && t.partien.every((p) => p.sieger !== null) && (t.art === 'liga' || t.partien.some((p) => p.runde === koRunden(t) - 1));
}

// ---------------- Auswertung ----------------

export interface Zahlen { punkte: number; darts: number; hoechste: number; finish: number; avg: number | null }

/** Average, höchste Aufnahme und bestes Finish je Spieler aus allen Turnier-Legs. */
export function turnierZahlen(t: Turnier, aufnahmen: Aufnahme[]): Zahlen[] {
  const legs = new Set(t.partien.flatMap((p) => p.legIds ?? []));
  const z: Zahlen[] = t.spieler.map(() => ({ punkte: 0, darts: 0, hoechste: 0, finish: 0, avg: null }));
  for (const a of aufnahmen) {
    if (!a.legId || !legs.has(a.legId) || a.bot) continue;
    const i = t.spieler.indexOf(a.spieler ?? '');
    if (i < 0) continue;
    const w = auswerten(a.restVorher ?? t.start, a.darts.map((d) => d.hit), a.doubleOut ?? t.doubleOut);
    z[i].punkte += w.punkte; z[i].darts += a.darts.length;
    z[i].hoechste = Math.max(z[i].hoechste, w.punkte);
    if (w.check) z[i].finish = Math.max(z[i].finish, a.restVorher ?? 0);
  }
  for (const x of z) x.avg = average(x.punkte, x.darts);
  return z;
}

export interface Zeile { i: number; spiele: number; siege: number; nieder: number; legsPlus: number; legsMinus: number; avg: number | null }

/** Tabelle bei Jeder gegen jeden: Siege, dann Leg-Differenz, gewonnene Legs, Direktvergleich, Average. */
export function tabelle(t: Turnier, aufnahmen: Aufnahme[]): Zeile[] {
  const z = turnierZahlen(t, aufnahmen);
  const rows: Zeile[] = t.spieler.map((_, i) => ({ i, spiele: 0, siege: 0, nieder: 0, legsPlus: 0, legsMinus: 0, avg: z[i].avg }));
  for (const p of t.partien) {
    if (p.sieger === null || p.a === null || p.b === null || !p.legs) continue;
    const [la, lb] = p.legs;
    const A = rows[p.a]; const B = rows[p.b];
    A.spiele++; B.spiele++;
    A.legsPlus += la; A.legsMinus += lb; B.legsPlus += lb; B.legsMinus += la;
    if (p.sieger === p.a) { A.siege++; B.nieder++; } else { B.siege++; A.nieder++; }
  }
  const direkt = (x: number, y: number) => {
    const p = t.partien.find((q) => q.sieger !== null && ((q.a === x && q.b === y) || (q.a === y && q.b === x)));
    return p ? (p.sieger === x ? -1 : 1) : 0;
  };
  return rows.sort((x, y) => y.siege - x.siege
    || (y.legsPlus - y.legsMinus) - (x.legsPlus - x.legsMinus)
    || y.legsPlus - x.legsPlus
    || direkt(x.i, y.i)
    || (y.avg ?? 0) - (x.avg ?? 0));
}

/** Plätze 1–3 (K.o.: beide Halbfinal-Verlierer teilen sich Platz 3). */
export function podest(t: Turnier, aufnahmen: Aufnahme[]): { platz: number; i: number }[] {
  if (t.art === 'liga') return tabelle(t, aufnahmen).slice(0, 3).map((z, k) => ({ platz: k + 1, i: z.i }));
  const R = koRunden(t);
  const finale = t.partien.find((p) => p.runde === R - 1);
  if (!finale || finale.sieger === null) return [];
  const verlierer = (p: Partie) => (p.sieger === p.a ? p.b : p.a);
  const out = [{ platz: 1, i: finale.sieger }, { platz: 2, i: verlierer(finale)! }];
  if (R >= 2) for (const p of t.partien.filter((q) => q.runde === R - 2 && q.b !== null)) out.push({ platz: 3, i: verlierer(p)! });
  return out;
}

export function rundenName(t: Turnier, r: number): string {
  if (t.art === 'liga') return `Runde ${r + 1}`;
  const bis = koRunden(t) - 1 - r;
  return bis === 0 ? 'Finale' : bis === 1 ? 'Halbfinale' : bis === 2 ? 'Viertelfinale' : bis === 3 ? 'Achtelfinale' : `Runde ${r + 1}`;
}

/** Anzahl echter Partien (ohne Freilose). */
export function partienZahl(art: TurnierArt, n: number): number {
  return art === 'liga' ? (n * (n - 1)) / 2 : n - 1;
}

/** Geschätzte Dauer in Minuten (ein Board). */
export function dauerMinuten(art: TurnierArt, n: number, legsZiel: number): number {
  const legsJePartie = legsZiel <= 1 ? 1 : legsZiel === 2 ? 2.5 : 4;
  return Math.round((partienZahl(art, n) * legsJePartie * MIN_PRO_LEG) / 5) * 5;
}

export function dauerText(min: number): string {
  if (min < 60) return `ca. ${Math.max(5, min)} Minuten`;
  const h = Math.round(min / 30) / 2;
  return `ca. ${String(h).replace('.', ',')} ${h === 1 ? 'Stunde' : 'Stunden'}`;
}

// ---------------- Speichern ----------------

const KEY = 'dart-turnier';
export function turnierLaden(): Turnier | null {
  try { const r = localStorage.getItem(KEY); return r ? (JSON.parse(r) as Turnier) : null; } catch { return null; }
}
export function turnierSpeichern(t: Turnier | null): void {
  try { if (t) localStorage.setItem(KEY, JSON.stringify(t)); else localStorage.removeItem(KEY); } catch { /* egal */ }
}
