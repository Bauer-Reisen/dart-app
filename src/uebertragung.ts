// Würfe eines Spielers von einem Gerät aufs andere bringen: per QR-Code-Folge (Kamera) oder als Datei.
// Ohne Server: Das Tablet zeigt die Würfe als Folge von QR-Codes, das Handy filmt sie ab.
import type { Hit, Ziel } from './board';
import { gruppenLegs, inGruppe } from './gruppe';
import { ICH, zielBereinigen, type Aufnahme, type Dart } from './speicher';

export interface Paket {
  name: string;          // Spieler auf dem abgebenden Gerät
  von: number;           // frühester Wurf
  bis: number;           // spätester Wurf
  aufnahmen: Aufnahme[]; // ohne Feld „spieler“
}

const wer = (a: Aufnahme) => a.spieler ?? ICH;

/** Würfe eines Spielers ab `seit` – Würfe aus Spielen mit anderen werden als „gruppe“ markiert, weil die Mitspieler nicht mitkommen. */
export function paketBauen(alle: Aufnahme[], name: string, seit = 0): Paket {
  const legs = gruppenLegs(alle);
  const aufnahmen = alle
    .filter((a) => !a.bot && wer(a) === name && a.start >= seit)
    .map((a) => {
      const { spieler: _s, ...rest } = a;
      return inGruppe(a, legs) ? { ...rest, gruppe: true } : rest;
    });
  return {
    name,
    von: aufnahmen.length ? Math.min(...aufnahmen.map((a) => a.start)) : 0,
    bis: aufnahmen.length ? Math.max(...aufnahmen.map((a) => a.ende)) : 0,
    aufnahmen,
  };
}

// ---------- kompakt kodieren ----------
type KDart = [number, string, number, string, number, number | null, number | null, number];

function dartKurz(d: Dart, start: number): KDart {
  return [d.hit.seg, d.hit.ring, d.ziel.seg, d.ziel.ring, d.t - start,
    d.p ? Math.round(d.p[0] * 10) : null, d.p ? Math.round(d.p[1] * 10) : null, d.frei ? 1 : 0];
}

function dartLang(k: KDart, start: number): Dart {
  const d: Dart = { hit: { seg: k[0], ring: k[1] } as Hit, ziel: { seg: k[2], ring: k[3] } as Ziel, t: start + k[4] };
  if (k[5] !== null && k[6] !== null) d.p = [k[5] / 10, k[6] / 10];
  if (k[7]) d.frei = true;
  return d;
}

function zuText(p: Paket): string {
  return JSON.stringify({
    v: 1, n: p.name, von: p.von, bis: p.bis,
    a: p.aufnahmen.map(({ darts, ...rest }) => ({ ...rest, d: darts.map((d) => dartKurz(d, rest.start)) })),
  });
}

function ausText(s: string): Paket {
  const o = JSON.parse(s);
  if (o?.v !== 1 || !Array.isArray(o.a) || typeof o.n !== 'string') throw new Error('Unbekannte Daten');
  return {
    name: o.n, von: o.von, bis: o.bis,
    aufnahmen: o.a.map(({ d, ...rest }: { d: KDart[]; start: number }) => zielBereinigen({ ...(rest as Omit<Aufnahme, 'darts'>), darts: d.map((k) => dartLang(k, rest.start)) } as Aufnahme)),
  };
}

async function packen(bytes: Uint8Array, richtung: 'ein' | 'aus'): Promise<Uint8Array> {
  const strom = richtung === 'ein' ? new CompressionStream('deflate-raw') : new DecompressionStream('deflate-raw');
  const aus = new Blob([bytes]).stream().pipeThrough(strom as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
  return new Uint8Array(await new Response(aus).arrayBuffer());
}

const kannPacken = () => typeof CompressionStream !== 'undefined';

function zuBase64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function ausBase64(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return b;
}

/** Paket → kurzer Text (Z = gepackt, J = ungepackt, falls das Gerät nicht packen kann). */
export async function kodieren(p: Paket): Promise<string> {
  const bytes = new TextEncoder().encode(zuText(p));
  return kannPacken() ? 'Z' + zuBase64(await packen(bytes, 'ein')) : 'J' + zuBase64(bytes);
}

export async function dekodieren(s: string): Promise<Paket> {
  const art = s[0];
  let bytes = ausBase64(s.slice(1));
  if (art === 'Z') bytes = await packen(bytes, 'aus');
  else if (art !== 'J') throw new Error('Unbekannte Daten');
  return ausText(new TextDecoder().decode(bytes));
}

// ---------- in QR-Teile zerlegen ----------
/** Zeichen je QR-Code: so groß, dass ein Handy ihn vom Tablet-Bildschirm sicher liest. */
export const TEIL_GROESSE = 450;
const KENNUNG = 'DART1';

/** Ein Teil: DART1|Kennung|Nummer|Anzahl|Daten */
export function teilen(text: string, id: string, groesse = TEIL_GROESSE): string[] {
  const n = Math.max(1, Math.ceil(text.length / groesse));
  return Array.from({ length: n }, (_, i) => `${KENNUNG}|${id}|${i}|${n}|${text.slice(i * groesse, (i + 1) * groesse)}`);
}

export interface Sammlung { id: string; n: number; teile: (string | null)[] }

export type Gelesen = { art: 'neu' | 'schon' | 'fremd'; s: Sammlung };

/** Einen gelesenen QR-Code einsortieren. Ein anderes Paket (neue Kennung) fängt von vorn an. */
export function einsammeln(s: Sammlung | null, code: string): Gelesen | null {
  const t = code.split('|');
  if (t.length < 5 || t[0] !== KENNUNG) return null;
  const [, id, is, ns] = t;
  const i = Number(is), n = Number(ns);
  if (!Number.isInteger(i) || !Number.isInteger(n) || n < 1 || i < 0 || i >= n) return null;
  const daten = t.slice(4).join('|');
  let neu = s;
  let art: Gelesen['art'] = 'neu';
  if (!neu || neu.id !== id || neu.n !== n) {
    art = neu ? 'fremd' : 'neu';
    neu = { id, n, teile: Array(n).fill(null) };
  }
  if (neu.teile[i] !== null) return { art: 'schon', s: neu };
  const teile = neu.teile.slice();
  teile[i] = daten;
  return { art, s: { ...neu, teile } };
}

export const angekommen = (s: Sammlung) => s.teile.filter((x) => x !== null).length;
export const vollstaendig = (s: Sammlung) => angekommen(s) === s.n;
export const zusammensetzen = (s: Sammlung) => s.teile.join('');

// ---------- übernehmen ----------
const schluessel = (a: Aufnahme) => `${a.start}|${a.darts.length}|${a.darts[0]?.t ?? ''}|${a.modus ?? 'training'}`;

/** Würfe dem Spieler `ziel` zuordnen und anhängen; schon vorhandene (gleicher Start, gleiche Darts) werden übersprungen. */
export function zusammenfuehren(alle: Aufnahme[], p: Paket, ziel: string): { liste: Aufnahme[]; neu: number; doppelt: number } {
  const da = new Set(alle.filter((a) => !a.bot && wer(a) === ziel).map(schluessel));
  const dazu: Aufnahme[] = [];
  let doppelt = 0;
  for (const a of p.aufnahmen) {
    const k = schluessel(a);
    if (da.has(k)) { doppelt++; continue; }
    da.add(k);
    const neu: Aufnahme = { ...a };
    if (ziel === ICH) delete neu.spieler; else neu.spieler = ziel;
    dazu.push(neu);
  }
  const liste = [...alle, ...dazu].sort((x, y) => x.start - y.start);
  return { liste, neu: dazu.length, doppelt };
}

/** Wie viele davon wären neu? (für die Vorschau vor dem Übernehmen) */
export function neuZaehlen(alle: Aufnahme[], p: Paket, ziel: string): number {
  return zusammenfuehren(alle, p, ziel).neu;
}

// ---------- Datei ----------
export interface UebertragDatei { art: 'dart-uebertragung'; daten: string }

export async function alsDatei(p: Paket): Promise<File> {
  const d: UebertragDatei = { art: 'dart-uebertragung', daten: await kodieren(p) };
  const tag = new Date().toISOString().slice(0, 10);
  return new File([JSON.stringify(d)], `dart-wuerfe-${tag}.json`, { type: 'application/json' });
}

/** Ist das eine Übertragungs-Datei? Dann das Paket, sonst null. */
export async function ausDatei(text: string): Promise<Paket | null> {
  try {
    const d = JSON.parse(text) as Partial<UebertragDatei>;
    return d?.art === 'dart-uebertragung' && typeof d.daten === 'string' ? await dekodieren(d.daten) : null;
  } catch {
    return null;
  }
}

// ---------- „seit der letzten Übertragung“ (auf dem abgebenden Gerät) ----------
const KEY_ZULETZT = 'dart-uebertragen';

export function zuletztLaden(name: string): number | null {
  try {
    const m = JSON.parse(localStorage.getItem(KEY_ZULETZT) ?? '{}');
    return typeof m[name] === 'number' ? m[name] : null;
  } catch { return null; }
}

export function zuletztMerken(name: string, bis: number): void {
  try {
    const m = JSON.parse(localStorage.getItem(KEY_ZULETZT) ?? '{}');
    m[name] = bis;
    localStorage.setItem(KEY_ZULETZT, JSON.stringify(m));
  } catch { /* egal */ }
}

/** Kurze Kennung, damit das Handy Teile verschiedener Übertragungen nicht mischt. */
export const neueKennung = () => Math.random().toString(36).slice(2, 7);
