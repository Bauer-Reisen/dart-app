// Genauere Analyse der Streuung auf einem Ziel (nur mit getippter Stelle, Triple/Doppel/Bull):
// 1. Normalwurf und Verreißer trennen: enger Kern + einzelne Ausreißer (mit Richtung)
// 2. Form des Kerns: rund, eher in die Höhe, eher zur Seite oder schräg
// 3. Wurf oder Hinstellen: Liegen die Darts einer Aufnahme eng und der ganze Haufen wandert von Aufnahme zu Aufnahme?
// Alles in mm auf einer echten Scheibe. Das Antippen ist nur auf ein paar mm genau – Unterschiede unter etwa 5 mm sind Rauschen.
import { sameZiel, unschaerfeKov, type Ziel } from './board';
import { zielPunkt } from './gegner';
import type { Dart } from './speicher';

export const MIN_STREU = 20;       // so viele getippte Darts braucht die Analyse
export const MIN_BESUCHE = 8;      // Aufnahmen mit mindestens 2 Darts für „Wurf oder Hinstellen“
const GRENZE_FAKTOR = 2.3;         // Verreißer: weiter als 2,3 × der halbe-Darts-Abstand (bei reinem Zufall nur ca. 2–3 %)
const GRENZE_MIN = 12;             // … und mindestens 12 mm vom Treffpunkt
export const VERREISSER_AB = 0.08; // erst ab 8 % Verreißern lohnt sich ein eigener Hinweis

export type Richtung8 = 'oben' | 'rechts oben' | 'rechts' | 'rechts unten' | 'unten' | 'links unten' | 'links' | 'links oben';
export type Form = 'rund' | 'hoehe' | 'seite' | 'schraeg-steigend' | 'schraeg-fallend';
export type Herkunft = 'wurf' | 'hinstellen' | 'beides';

export interface Streuung {
  n: number;
  /** Mittlerer Treffpunkt der normalen Darts relativ zur Zielmitte (mm, x rechts, y unten). */
  mx: number; my: number;
  /** 2 von 3 normalen Darts liegen in diesem Radius um den Treffpunkt (mm). */
  kern: number;
  /** wie kern, aber mit der Tipp-Unschärfe (so liegen die Punkte im Bild) */
  kernRoh: number;
  /** so viel der gemessenen Streuung kommt im Mittel vom Antippen (± mm je Richtung) */
  tipp: number;
  normal: [number, number][];
  verreisser: [number, number][];
  anteil: number;                      // Anteil Verreißer
  grenze: number;                      // ab diesem Abstand gilt ein Dart als Verreißer (mm)
  richtung: Richtung8 | null;          // wohin die Verreißer meist gehen (null = in alle Richtungen)
  form: { art: Form; lang: number; kurz: number }; // ± mm entlang der langen und kurzen Achse
  herkunft: { art: Herkunft; anteil: number; innen: number; wandern: number; besuche: number } | null;
}

/** Darts in Aufnahmen gruppieren: aufeinanderfolgend, gleiches Ziel, höchstens 3, kurz nacheinander getippt. */
export function inBesuche(darts: Dart[]): Dart[][] {
  const aus: Dart[][] = [];
  let akt: Dart[] = [];
  for (const d of darts) {
    const v = akt[akt.length - 1];
    if (v && (akt.length >= 3 || !sameZiel(v.ziel, d.ziel) || d.t - v.t > 20000 || d.t < v.t)) { aus.push(akt); akt = []; }
    akt.push(d);
  }
  if (akt.length) aus.push(akt);
  return aus;
}

const median = (l: number[]) => { const s = [...l].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const quantil = (l: number[], q: number) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

const RICHTUNGEN: Richtung8[] = ['rechts', 'rechts unten', 'unten', 'links unten', 'links', 'links oben', 'oben', 'rechts oben'];
function richtung8(x: number, y: number): Richtung8 {
  const w = Math.atan2(y, x); // y nach unten
  return RICHTUNGEN[((Math.round(w / (Math.PI / 4)) % 8) + 8) % 8];
}

export function streuung(darts: Dart[], z: Ziel): Streuung | null {
  if (z.ring === 'S') return null;
  const [zx, zy] = zielPunkt(z);
  const brauchbar = (d: Dart) => !!d.p && !d.frei && d.hit.ring !== 'BOUNCE' && sameZiel(d.ziel, z);
  const besuche = inBesuche(darts.filter(brauchbar));
  const pkt = (d: Dart): [number, number] => [d.p![0] - zx, d.p![1] - zy];
  const alle = besuche.flat().map(pkt);
  const n = alle.length;
  if (n < MIN_STREU) return null;

  // Treffpunkt robust bestimmen: Start beim Median, dann Mittelwert der normalen Darts
  let cx = median(alle.map((p) => p[0]));
  let cy = median(alle.map((p) => p[1]));
  let grenze = 0;
  for (let k = 0; k < 4; k++) {
    const abst = alle.map((p) => Math.hypot(p[0] - cx, p[1] - cy));
    grenze = Math.max(GRENZE_FAKTOR * median(abst), GRENZE_MIN);
    const kern = alle.filter((_, i) => abst[i] <= grenze);
    cx = kern.reduce((s, p) => s + p[0], 0) / kern.length;
    cy = kern.reduce((s, p) => s + p[1], 0) / kern.length;
  }
  const istNormal = (p: [number, number]) => Math.hypot(p[0] - cx, p[1] - cy) <= grenze;
  const normal = alle.filter(istNormal);
  const verreisser = alle.filter((p) => !istNormal(p));
  const kernRoh = quantil(normal.map((p) => Math.hypot(p[0] - cx, p[1] - cy)), 2 / 3);

  // Richtung der Verreißer: nur wenn sie gebündelt in eine Richtung gehen
  let richtung: Richtung8 | null = null;
  if (verreisser.length >= 4) {
    let ux = 0, uy = 0;
    for (const p of verreisser) { const l = Math.hypot(p[0] - cx, p[1] - cy); ux += (p[0] - cx) / l; uy += (p[1] - cy) / l; }
    ux /= verreisser.length; uy /= verreisser.length;
    if (Math.hypot(ux, uy) >= 0.5) richtung = richtung8(ux, uy);
  }

  // Form des Kerns: Hauptachsen der Streuung
  const m = normal.length;
  const rxx = normal.reduce((s, p) => s + (p[0] - cx) ** 2, 0) / m;
  const ryy = normal.reduce((s, p) => s + (p[1] - cy) ** 2, 0) / m;
  const rxy = normal.reduce((s, p) => s + (p[0] - cx) * (p[1] - cy), 0) / m;
  // Tipp-Unschärfe herausrechnen: Der Finger trifft nie genau – im Singlefeld zählt 1 mm Finger mehrere mm auf der echten Scheibe.
  const u = unschaerfeKov(normal.map((q) => [q[0] + zx, q[1] + zy]));
  const sxx = Math.max(rxx - u.xx, rxx * 0.25);
  const syy = Math.max(ryy - u.yy, ryy * 0.25);
  const sxy = Math.abs(rxy - u.xy) <= Math.sqrt(sxx * syy) ? rxy - u.xy : Math.sign(rxy - u.xy) * Math.sqrt(sxx * syy);
  const faktor = rxx + ryy > 0 ? Math.sqrt((sxx + syy) / (rxx + ryy)) : 1;
  const kern = kernRoh * faktor;
  const tipp = Math.sqrt((u.xx + u.yy) / 2);
  const spur = sxx + syy, diff = Math.sqrt(((sxx - syy) / 2) ** 2 + sxy ** 2);
  const lang = Math.sqrt(spur / 2 + diff), kurz = Math.sqrt(Math.max(0, spur / 2 - diff));
  const winkel = (0.5 * Math.atan2(2 * sxy, sxx - syy) * 180) / Math.PI; // 0 = waagerecht, + = nach rechts unten
  let art: Form = 'rund';
  if (lang >= 5 && lang >= 1.4 * kurz) {
    const a = Math.abs(winkel);
    art = a <= 25 ? 'seite' : a >= 65 ? 'hoehe' : winkel > 0 ? 'schraeg-fallend' : 'schraeg-steigend';
  }

  // Wurf oder Hinstellen: Streuung innerhalb einer Aufnahme gegen Wandern des Aufnahme-Mittelpunkts
  let herkunft: Streuung['herkunft'] = null;
  const gruppen = besuche.map((b) => b.map(pkt).filter(istNormal)).filter((g) => g.length >= 2);
  if (gruppen.length >= MIN_BESUCHE) {
    let qInnen = 0, fg = 0, kSumme = 0;
    const mitten = gruppen.map((g) => {
      const gx = g.reduce((s, p) => s + p[0], 0) / g.length;
      const gy = g.reduce((s, p) => s + p[1], 0) / g.length;
      for (const p of g) qInnen += (p[0] - gx) ** 2 + (p[1] - gy) ** 2;
      fg += g.length - 1; kSumme += g.length;
      return [gx, gy];
    });
    const innenRoh = qInnen / fg; // Streuung innerhalb einer Aufnahme (x + y), mit Tipp-Unschärfe
    const ax = mitten.reduce((s, p) => s + p[0], 0) / mitten.length;
    const ay = mitten.reduce((s, p) => s + p[1], 0) / mitten.length;
    const zwischenRoh = mitten.reduce((s, p) => s + (p[0] - ax) ** 2 + (p[1] - ay) ** 2, 0) / (mitten.length - 1);
    const kMittel = kSumme / gruppen.length;
    const wandern = Math.max(0, zwischenRoh - innenRoh / kMittel); // was über den Zufall hinaus wandert
    const innen = Math.max(innenRoh - (u.xx + u.yy), innenRoh * 0.25);   // ohne Tipp-Unschärfe
    const anteil = wandern / (wandern + innen);
    herkunft = {
      art: anteil >= 0.35 ? 'hinstellen' : anteil <= 0.15 ? 'wurf' : 'beides',
      anteil,
      innen: Math.sqrt(innen / 2),   // ± mm je Richtung
      wandern: Math.sqrt(wandern / 2),
      besuche: gruppen.length,
    };
  }

  return { n, mx: cx, my: cy, kern, kernRoh, tipp, normal, verreisser, anteil: verreisser.length / n, grenze, richtung, form: { art, lang, kurz }, herkunft };
}

// ---------------- Texte ----------------
const mm = (x: number) => `${Math.round(Math.abs(x))} mm`;
const jeder = (a: number) => { const k = Math.round(1 / a); return k <= 2 ? 'fast jeder 2.' : `etwa jeder ${k}.`; };

export const FORM_TEXT: Record<Form, string> = {
  rund: 'rund – etwa gleich viel in der Höhe wie zur Seite',
  hoehe: 'eher in die Höhe gezogen',
  seite: 'eher in die Breite gezogen',
  'schraeg-steigend': 'schräg (von links unten nach rechts oben)',
  'schraeg-fallend': 'schräg (von links oben nach rechts unten)',
};

/** Die drei Befunde als kurze Sätze für die Statistik-Karte. */
export function streuSaetze(s: Streuung): { titel: string; text: string }[] {
  const aus: { titel: string; text: string }[] = [];
  const genau = (s.kern < 6 ? ' Enger lässt sich mit Antippen kaum messen.' : '') + (s.kernRoh - s.kern >= 0.5 ? ` Die Ungenauigkeit beim Antippen (im Bild sind es ${mm(s.kernRoh)}) ist schon herausgerechnet.` : '');
  aus.push({
    titel: 'Normalwurf',
    text: `2 von 3 normalen Darts landen in einem Kreis mit ${mm(s.kern)} Radius um deinen Treffpunkt.${genau}`,
  });
  aus.push({
    titel: 'Verreißer',
    text: s.anteil < VERREISSER_AB
      ? `Kaum welche (${s.verreisser.length} von ${s.n}) – deine Streuung ist gleichmäßig, keine einzelnen Ausrutscher.`
      : `${jeder(s.anteil)} Dart (${s.verreisser.length} von ${s.n}) liegt deutlich außerhalb, mehr als ${mm(s.grenze)} vom Treffpunkt. ${
        s.richtung ? `Meist nach ${s.richtung} – das ist ein Muster, kein Zufall.` : 'Sie gehen in verschiedene Richtungen.'}`,
  });
  const f = s.form;
  aus.push({
    titel: 'Form',
    text: f.art === 'rund'
      ? `Rund – etwa gleich viel in der Höhe wie zur Seite (±${mm(f.lang)}).`
      : `${FORM_TEXT[f.art][0].toUpperCase() + FORM_TEXT[f.art].slice(1)}: ±${mm(f.lang)} in die eine, nur ±${mm(f.kurz)} in die andere Richtung.`,
  });
  const h = s.herkunft;
  if (h) {
    aus.push({
      titel: 'Wurf oder Hinstellen',
      text: h.art === 'hinstellen'
        ? `Innerhalb einer Aufnahme liegen deine Darts enger (±${mm(h.innen)}). Von Aufnahme zu Aufnahme wandert der ganze Haufen (±${mm(h.wandern)}) – das liegt eher am Hinstellen und Ausrichten als am Wurf.`
        : h.art === 'wurf'
          ? `Der Haufen bleibt von Aufnahme zu Aufnahme an derselben Stelle. Die Streuung entsteht im Wurf selbst (±${mm(h.innen)} schon innerhalb einer Aufnahme).`
          : `Beides spielt mit: innerhalb einer Aufnahme ±${mm(h.innen)}, dazu wandert der Haufen von Aufnahme zu Aufnahme etwa ±${mm(h.wandern)}.`,
    });
  }
  return aus;
}
