// Turnier: Einrichten, Übersicht (Jetzt / Danach, Tabelle oder Baum) und Siegerehrung.
import { useState } from 'react';
import type { Aufnahme } from './speicher';
import {
  KO_AB, MAX_TURNIER, MIN_TURNIER, dauerMinuten, dauerText, istFertig, koRunden, partienZahl, podest, reihenfolge, rundenName,
  tabelle, turnierAnlegen, turnierZahlen, type Partie, type Turnier, type TurnierArt,
} from './turnier';

const KEY_EINST = 'dart-turnier-einstellung';
const LAENGE: [number, string][] = [[1, '1 Leg'], [2, 'Best of 3'], [3, 'Best of 5']];

export function TurnierNeu({ bekannte, vorauswahl, onStart, onAbbruch }: { bekannte: string[]; vorauswahl: string[]; onStart: (t: Turnier) => void; onAbbruch: () => void }) {
  const einst = (() => {
    try { const x = JSON.parse(localStorage.getItem(KEY_EINST) ?? 'null'); if (x && typeof x.start === 'number') return x as { start: number; doubleOut: boolean; legsZiel: number }; } catch { /* egal */ }
    return { start: 501, doubleOut: true, legsZiel: 1 };
  })();
  const [wer, setWer] = useState<string[]>(vorauswahl.filter((n) => n.trim()));
  const [alle, setAlle] = useState<string[]>(() => [...new Set([...bekannte, ...vorauswahl.filter((n) => n.trim())])]);
  const [neu, setNeu] = useState('');
  const [start, setStart] = useState(einst.start);
  const [doubleOut, setDoubleOut] = useState(einst.doubleOut);
  const [legsZiel, setLegsZiel] = useState(einst.legsZiel);
  const [artWahl, setArtWahl] = useState<TurnierArt | null>(null);
  const n = wer.length;
  const art: TurnierArt = artWahl ?? (n >= KO_AB ? 'ko' : 'liga');

  function umschalten(name: string) {
    setWer(wer.includes(name) ? wer.filter((x) => x !== name) : n < MAX_TURNIER ? [...wer, name] : wer);
  }
  function hinzu() {
    const x = neu.trim();
    if (!x) return;
    if (!alle.includes(x)) setAlle([...alle, x]);
    if (!wer.includes(x) && n < MAX_TURNIER) setWer([...wer, x]);
    setNeu('');
  }
  function los() {
    try { localStorage.setItem(KEY_EINST, JSON.stringify({ start, doubleOut, legsZiel })); } catch { /* egal */ }
    onStart(turnierAnlegen({ art, spieler: wer, start, doubleOut, legsZiel }));
  }

  return (
    <div className="seite turnier">
      <div className="stats-kopf">
        <button className="btn" onClick={onAbbruch}>‹ Menü</button>
        <h2>🏆 Neues Turnier</h2>
      </div>

      <h3>Wer spielt mit? <small className="leise">({n} von höchstens {MAX_TURNIER})</small></h3>
      <div className="turnier-wer">
        {alle.map((name) => (
          <button key={name} className={'btn' + (wer.includes(name) ? ' an' : '')} onClick={() => umschalten(name)} aria-pressed={wer.includes(name)}>
            {wer.includes(name) ? '✓ ' : ''}{name}
          </button>
        ))}
      </div>
      <div className="spielerzeile">
        <input value={neu} maxLength={24} placeholder="Neuer Spieler" onChange={(e) => setNeu(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') hinzu(); }} />
        <button className="btn" onClick={hinzu} disabled={!neu.trim()}>＋</button>
      </div>
      {n < MIN_TURNIER && <p className="info klein">Ein Turnier braucht mindestens {MIN_TURNIER} Spieler. Zu zweit einfach ein normales 501 spielen.</p>}

      <h3>Turnierart</h3>
      <div className="ringwahl">
        <button className={'btn' + (art === 'liga' ? ' an' : '')} onClick={() => setArtWahl('liga')}>Jeder gegen jeden</button>
        <button className={'btn' + (art === 'ko' ? ' an' : '')} onClick={() => setArtWahl('ko')}>K.o.-System</button>
      </div>
      <p className="info klein">
        {art === 'liga'
          ? 'Jeder spielt einmal gegen jeden. Es gibt eine Tabelle: erst Siege, dann Legs, dann der direkte Vergleich.'
          : 'Die Paarungen werden ausgelost, wer verliert, ist raus. Geht die Zahl nicht auf, bekommt jemand ein Freilos und ist eine Runde weiter.'}
        {n >= MIN_TURNIER && <> <b>{partienZahl(art, n)} Partien, {dauerText(dauerMinuten(art, n, legsZiel))}</b>{art === 'liga' && n >= KO_AB ? ' – bei so vielen Spielern ist K.o. deutlich kürzer.' : '.'}</>}
      </p>

      <h3>Spiel</h3>
      <div className="ringwahl">
        {[501, 301].map((s) => <button key={s} className={'btn' + (start === s ? ' an' : '')} onClick={() => setStart(s)}>{s}</button>)}
      </div>
      <div className="ringwahl">
        <button className={'btn' + (doubleOut ? ' an' : '')} onClick={() => setDoubleOut(true)}>mit Doppel</button>
        <button className={'btn' + (!doubleOut ? ' an' : '')} onClick={() => setDoubleOut(false)}>beliebig</button>
      </div>
      <h3>Länge einer Partie</h3>
      <div className="ringwahl">
        {LAENGE.map(([k, t]) => <button key={k} className={'btn' + (legsZiel === k ? ' an' : '')} onClick={() => setLegsZiel(k)}>{t}</button>)}
      </div>

      <button className="btn gross los" disabled={n < MIN_TURNIER} onClick={los}>🎲 Auslosen &amp; los</button>
    </div>
  );
}

// ---------------- Übersicht ----------------

interface AnsichtProps {
  turnier: Turnier;
  aufnahmen: Aufnahme[];
  laufend: string | null; // Partie, die gerade als 501 offen ist
  onSpielen: (p: Partie) => void;
  onSpaeter: (p: Partie) => void;
  onBeenden: () => void;
  onMenu: () => void;
}

export function TurnierAnsicht({ turnier: t, aufnahmen, laufend, onSpielen, onSpaeter, onBeenden, onMenu }: AnsichtProps) {
  const name = (i: number | null) => (i === null ? '?' : t.spieler[i]);
  const fertig = istFertig(t);
  const folge = reihenfolge(t);
  const jetzt = folge.find((p) => p.id === laufend) ?? folge[0];
  const danach = folge.filter((p) => p !== jetzt);
  const gespielt = t.partien.filter((p) => p.b !== null && p.sieger !== null).length;
  const art = `${t.start} · ${t.doubleOut ? 'Double-Out' : 'beliebig aus'} · ${LAENGE.find(([k]) => k === t.legsZiel)?.[1] ?? ''}`;

  return (
    <div className="seite turnier">
      <div className="stats-kopf">
        <button className="btn" onClick={onMenu}>‹ Menü</button>
        <h2>🏆 Turnier</h2>
      </div>
      <p className="info klein">{t.art === 'liga' ? 'Jeder gegen jeden' : 'K.o.-System'} · {t.spieler.length} Spieler · {art}{t.art === 'liga' || !fertig ? ` · ${gespielt} von ${t.art === 'liga' ? t.partien.length : t.spieler.length - 1} Partien gespielt` : ''}</p>

      {fertig ? <Siegerehrung t={t} aufnahmen={aufnahmen} /> : jetzt && (
        <div className="turnier-jetzt">
          <small>{t.art === 'liga' ? `Partie ${gespielt + 1} von ${t.partien.length}` : rundenName(t, jetzt.runde)} · Jetzt</small>
          <div className="paar"><b>{name(jetzt.a)}</b> <span>gegen</span> <b>{name(jetzt.b)}</b></div>
          <small className="leise">{name(jetzt.a)} wirft zuerst an.</small>
          <button className="btn gross an" onClick={() => onSpielen(jetzt)}>{laufend === jetzt.id ? '▶ Weiter spielen' : '▶ Partie starten'}</button>
          {laufend !== jetzt.id && danach.length > 0 && <button className="btn klein-btn" onClick={() => onSpaeter(jetzt)}>Später spielen</button>}
          {danach[0] && <p className="danach">Danach: <b>{name(danach[0].a)}</b> gegen <b>{name(danach[0].b)}</b> – schon mal einwerfen 🎯</p>}
        </div>
      )}
      {!fertig && !jetzt && <p className="info">Warten auf Ergebnisse aus der Runde davor …</p>}

      {t.art === 'liga' ? <Tabelle t={t} aufnahmen={aufnahmen} /> : <Baum t={t} />}

      {t.art === 'liga' && (
        <>
          <h3>Partien <small className="leise">(offene in der geplanten Reihenfolge)</small></h3>
          <ul className="turnier-partien">
            {[...t.partien.filter((p) => p.sieger !== null).sort((x, y) => (x.um ?? 0) - (y.um ?? 0)), ...folge].map((p) => (
              <li key={p.id} className={p.sieger === null ? 'offen' : ''}>
                <span className={p.sieger === p.a ? 'sieg' : ''}>{name(p.a)}</span>
                <b>{p.legs ? `${p.legs[0]} : ${p.legs[1]}` : '–'}</b>
                <span className={p.sieger === p.b ? 'sieg' : ''}>{name(p.b)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <button className="btn gross" style={{ marginTop: 16 }} onClick={() => {
        if (fertig || confirm('Turnier wirklich beenden? Die Ergebnisse gehen verloren (die Würfe bleiben in der Statistik).')) onBeenden();
      }}>{fertig ? 'Turnier abschließen' : 'Turnier beenden'}</button>
      <p className="info klein">Die Würfe zählen in der Statistik jedes Spielers unter „In der Gruppe“.</p>
    </div>
  );
}

function Tabelle({ t, aufnahmen }: { t: Turnier; aufnahmen: Aufnahme[] }) {
  const tab = tabelle(t, aufnahmen);
  return (
    <>
      <h3>Tabelle</h3>
      <table className="turnier-tabelle">
        <thead><tr><th>#</th><th className="links">Spieler</th><th>Sp</th><th>S</th><th>Legs</th><th>Ø</th></tr></thead>
        <tbody>
          {tab.map((z, k) => (
            <tr key={z.i}>
              <td>{k + 1}</td>
              <td className="links">{t.spieler[z.i]}</td>
              <td>{z.spiele}</td>
              <td><b>{z.siege}</b></td>
              <td>{z.legsPlus}:{z.legsMinus}</td>
              <td>{z.avg?.toFixed(1) ?? '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="info klein">Sp = Partien · S = Siege · Legs = gewonnen:verloren · Ø = Average im Turnier</p>
    </>
  );
}

function Baum({ t }: { t: Turnier }) {
  const name = (i: number | null) => (i === null ? '?' : t.spieler[i]);
  return (
    <div className="turnier-baum">
      {Array.from({ length: koRunden(t) }, (_, r) => (
        <div key={r} className="runde">
          <h3>{rundenName(t, r)}</h3>
          {t.partien.filter((p) => p.runde === r).sort((x, y) => x.pos - y.pos).map((p) => (
            <div key={p.id} className={'baum-partie' + (p.sieger === null ? ' offen' : '')}>
              {p.b === null && r === 0 ? (
                <><span className="sieg">{name(p.a)}</span><b>Freilos</b><span /></>
              ) : (
                <>
                  <span className={p.sieger !== null && p.sieger === p.a ? 'sieg' : ''}>{name(p.a)}</span>
                  <b>{p.legs ? `${p.legs[0]} : ${p.legs[1]}` : 'gegen'}</b>
                  <span className={p.sieger !== null && p.sieger === p.b ? 'sieg' : ''}>{name(p.b)}</span>
                </>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Siegerehrung({ t, aufnahmen }: { t: Turnier; aufnahmen: Aufnahme[] }) {
  const p = podest(t, aufnahmen);
  const z = turnierZahlen(t, aufnahmen);
  const bester = (f: (i: number) => number) => {
    let k = -1;
    z.forEach((_, i) => { if (f(i) > 0 && (k < 0 || f(i) > f(k))) k = i; });
    return k;
  };
  const avg = bester((i) => z[i].avg ?? 0);
  const hoch = bester((i) => z[i].hoechste);
  const fin = bester((i) => z[i].finish);
  const MEDAILLE = ['', '🥇', '🥈', '🥉'];
  return (
    <div className="turnier-sieger">
      <h3>🏆 {t.spieler[p[0]?.i ?? 0]} gewinnt das Turnier!</h3>
      <ol>
        {p.map((x) => <li key={x.i}>{MEDAILLE[x.platz]} <b>{t.spieler[x.i]}</b>{x.platz === 3 && t.art === 'ko' ? <small className="leise"> (Halbfinale)</small> : null}</li>)}
      </ol>
      <div className="rekorde">
        {avg >= 0 && <p>Bester Average: <b>{t.spieler[avg]}</b> Ø {z[avg].avg!.toFixed(1)}</p>}
        {hoch >= 0 && <p>Höchste Aufnahme: <b>{t.spieler[hoch]}</b> {z[hoch].hoechste}</p>}
        {fin >= 0 && <p>Bestes Finish: <b>{t.spieler[fin]}</b> {z[fin].finish}</p>}
      </div>
    </div>
  );
}
