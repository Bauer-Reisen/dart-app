// Würfe weitergeben (zeigt QR-Codes nacheinander) und Würfe holen (Kamera liest sie ein).
import { useEffect, useMemo, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';
import type { Aufnahme } from './speicher';
import {
  alsDatei, angekommen, ausDatei, dekodieren, einsammeln, kodieren, neueKennung, paketBauen, TEIL_GROESSE, teilen, vollstaendig,
  zuletztLaden, zuletztMerken, zusammenfuehren, zusammensetzen, type Paket, type Sammlung,
} from './uebertragung';

const datum = (ms: number) => new Date(ms).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: '2-digit' });
const zeitraumText = (p: Paket) => (datum(p.von) === datum(p.bis) ? `am ${datum(p.von)}` : `${datum(p.von)} – ${datum(p.bis)}`);
const darts = (p: Paket) => p.aufnahmen.reduce((s, a) => s + a.darts.length, 0);

/** QR-Code als SVG-Pfad (scharf in jeder Größe). */
function QrBild({ text }: { text: string }) {
  const { n, d } = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(text, 'Byte');
    q.make();
    const n = q.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    return { n, d };
  }, [text]);
  return (
    <svg className="qr-gross" viewBox={`-4 -4 ${n + 8} ${n + 8}`} shapeRendering="crispEdges" role="img" aria-label="QR-Code mit deinen Würfen">
      <rect x={-4} y={-4} width={n + 8} height={n + 8} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}

async function dateiTeilen(p: Paket) {
  const f = await alsDatei(p);
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [f] })) {
    try { await nav.share({ files: [f], title: 'Dart-Würfe' }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(f);
  const a = document.createElement('a');
  a.href = url; a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ---------------- Tablet: weitergeben ----------------
type Zeitraum = 'neu' | 'heute' | 'woche' | 'alles';

export function WeitergebenFenster({ alle, name, onZu }: { alle: Aufnahme[]; name: string; onZu: () => void }) {
  const zuletzt = zuletztLaden(name);
  const [zr, setZr] = useState<Zeitraum>(zuletzt ? 'neu' : 'alles');
  const [teile, setTeile] = useState<string[] | null>(null);
  const [i, setI] = useState(0);
  const [pause, setPause] = useState(false);
  const [tempo, setTempo] = useState(700);

  const seit = useMemo(() => {
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    return zr === 'neu' ? (zuletzt ?? 0) + 1 : zr === 'heute' ? heute.getTime() : zr === 'woche' ? heute.getTime() - 6 * 864e5 : 0;
  }, [zr, zuletzt]);
  const paket = useMemo(() => paketBauen(alle, name, seit), [alle, name, seit]);
  const gruppe = paket.aufnahmen.filter((a) => a.gruppe).length;

  // vorher ausrechnen, wie viele QR-Codes es werden
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let weg = false;
    setText(null);
    if (paket.aufnahmen.length) kodieren(paket).then((t) => { if (!weg) setText(t); });
    return () => { weg = true; };
  }, [paket]);
  const anzahl = text ? Math.ceil(text.length / TEIL_GROESSE) : null;
  const sekunden = anzahl ? Math.ceil((anzahl * 0.7) / 5) * 5 : 0;

  function zeigen() {
    if (!text) return;
    setTeile(teilen(text, neueKennung()));
    setI(0);
  }

  useEffect(() => {
    if (!teile || teile.length < 2 || pause) return;
    const h = setInterval(() => setI((x) => (x + 1) % teile.length), tempo);
    return () => clearInterval(h);
  }, [teile, pause, tempo]);

  const optionen: [Zeitraum, string][] = [
    ...(zuletzt ? [['neu', `Neu seit ${datum(zuletzt)}`] as [Zeitraum, string]] : []),
    ['heute', 'Heute'], ['woche', '7 Tage'], ['alles', 'Alles'],
  ];

  return (
    <div className="wahl mitte" onClick={onZu}>
      <div className="wahl-box hilfe-box tipp-box uebertragen" onClick={(e) => e.stopPropagation()}>
        <h3>📲 Würfe von {name} weitergeben</h3>
        {!teile ? (
          <>
            <p className="info klein">Das andere Gerät öffnet die App unter <b>Statistik → 📥 Würfe holen</b> und hält die Kamera auf diesen Bildschirm.</p>
            <div className="ringwahl">
              {optionen.map(([k, t]) => <button key={k} className={'btn' + (zr === k ? ' an' : '')} onClick={() => setZr(k)}>{t}</button>)}
            </div>
            <p className="info">
              {paket.aufnahmen.length
                ? <><b>{paket.aufnahmen.length} Aufnahmen</b> · {darts(paket)} Darts · {zeitraumText(paket)}</>
                : 'In diesem Zeitraum gibt es keine Würfe.'}
            </p>
            {anzahl !== null && (
              <p className="info klein">
                {anzahl === 1 ? 'Passt in einen QR-Code.' : `${anzahl} QR-Codes nacheinander · ein Durchlauf ca. ${sekunden < 60 ? `${sekunden} Sekunden` : `${Math.round(sekunden / 60)} Minuten`}.`}
                {anzahl > 80 && ' Das sind sehr viele – als Datei geht es schneller, oder nimm einen kürzeren Zeitraum.'}
              </p>
            )}
            {gruppe > 0 && <p className="info klein">{gruppe} davon aus Spielen mit anderen – die Würfe der Mitspieler kommen nicht mit, die Aufnahmen zählen drüben unter „in der Gruppe“.</p>}
            <button className="btn gross an breit" disabled={!text} onClick={zeigen}>QR-Code zeigen</button>
            <button className="btn breit" disabled={!paket.aufnahmen.length} onClick={() => dateiTeilen(paket)}>Als Datei teilen (Mail, AirDrop, Quick Share)</button>
          </>
        ) : (
          <>
            <button className="qr-knopf" onClick={() => setPause((p) => !p)} aria-label={pause ? 'Weiter' : 'Anhalten'}>
              <QrBild text={teile[i]} />
            </button>
            {teile.length > 1 ? (
              <>
                <p className="info"><b>Teil {i + 1} von {teile.length}</b>{pause ? ' · angehalten' : ''}</p>
                <p className="info klein">Die Codes wechseln von selbst. Halte das Handy ruhig davor, bis dort „fertig“ steht – fehlende Teile kommen beim nächsten Durchlauf.</p>
                <div className="ringwahl">
                  <button className={'btn' + (tempo === 1200 ? ' an' : '')} onClick={() => setTempo(1200)}>Langsam</button>
                  <button className={'btn' + (tempo === 700 ? ' an' : '')} onClick={() => setTempo(700)}>Normal</button>
                  <button className="btn" onClick={() => setPause((p) => !p)}>{pause ? '▶ Weiter' : '⏸ Anhalten'}</button>
                </div>
              </>
            ) : <p className="info klein">Halte das Handy davor, bis dort „fertig“ steht.</p>}
            <button className="btn gross an breit" onClick={() => { zuletztMerken(name, paket.bis); onZu(); }}>✓ Ist angekommen</button>
            <p className="info klein">Danach bietet die App beim nächsten Mal nur die neuen Würfe an.</p>
          </>
        )}
        <button className="btn breit" onClick={onZu}>{teile ? 'Abbrechen' : 'Schließen'}</button>
      </div>
    </div>
  );
}

// ---------------- Handy: holen ----------------
interface HolenProps {
  alle: Aufnahme[];
  liste: string[];
  ich: string;
  start?: Paket | null;
  onUebernehmen: (liste: Aufnahme[]) => void;
  onZu: () => void;
}

export function HolenFenster({ alle, liste, ich, start = null, onUebernehmen, onZu }: HolenProps) {
  const [paket, setPaket] = useState<Paket | null>(start);
  const [samml, setSamml] = useState<Sammlung | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [ziel, setZiel] = useState<string>(ich);
  const [fertig, setFertig] = useState<{ neu: number; doppelt: number } | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const datei = useRef<HTMLInputElement>(null);
  const sammlRef = useRef<Sammlung | null>(null);

  useEffect(() => { if (paket) setZiel(liste.includes(paket.name) ? paket.name : ich); }, [paket]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kamera an, solange noch kein Paket da ist
  useEffect(() => {
    if (paket) return;
    let aus = false;
    let strom: MediaStream | null = null;
    let timer = 0;
    const leinwand = document.createElement('canvas');
    const ctx = leinwand.getContext('2d', { willReadFrequently: true });
    (async () => {
      try {
        const [{ default: jsQR }, s] = await Promise.all([
          import('jsqr'),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }),
        ]);
        strom = s;
        if (aus) { s.getTracks().forEach((t) => t.stop()); return; }
        const v = video.current!;
        v.srcObject = s;
        await v.play().catch(() => {});
        const lesen = async () => {
          if (aus) return;
          if (v.readyState >= 2 && ctx && v.videoWidth) {
            const f = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight));
            leinwand.width = Math.round(v.videoWidth * f);
            leinwand.height = Math.round(v.videoHeight * f);
            ctx.drawImage(v, 0, 0, leinwand.width, leinwand.height);
            const bild = ctx.getImageData(0, 0, leinwand.width, leinwand.height);
            const code = jsQR(bild.data, bild.width, bild.height, { inversionAttempts: 'dontInvert' });
            if (code?.data) {
              const g = einsammeln(sammlRef.current, code.data);
              if (g && g.art !== 'schon') {
                sammlRef.current = g.s;
                setSamml(g.s);
                setFehler(null);
                navigator.vibrate?.(20);
                if (vollstaendig(g.s)) {
                  try { setPaket(await dekodieren(zusammensetzen(g.s))); }
                  catch { setFehler('Die Daten passen nicht zusammen. Bitte noch einmal von vorn.'); sammlRef.current = null; setSamml(null); }
                  return;
                }
              } else if (!g && !sammlRef.current) setFehler('Das ist kein QR-Code mit Würfen. Auf dem anderen Gerät: Statistik → 📲 Würfe weitergeben.');
            }
          }
          timer = window.setTimeout(lesen, 80);
        };
        lesen();
      } catch (e) {
        const n = (e as Error).name;
        setFehler(n === 'NotAllowedError'
          ? 'Die Kamera ist nicht erlaubt. Erlaube sie in den Einstellungen des Browsers für diese Seite – oder nimm „Datei wählen“.'
          : 'Die Kamera lässt sich nicht öffnen. Nimm stattdessen „Datei wählen“.');
      }
    })();
    return () => { aus = true; clearTimeout(timer); strom?.getTracks().forEach((t) => t.stop()); };
  }, [paket]);

  async function dateiGewaehlt(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const p = await ausDatei(await f.text());
    if (p) setPaket(p); else setFehler('Diese Datei enthält keine weitergegebenen Würfe. (Eine Sicherung lädst du unter „Datei laden“.)');
  }

  const vorschau = paket ? zusammenfuehren(alle, paket, ziel) : null;
  const gruppe = paket ? paket.aufnahmen.filter((a) => a.gruppe).length : 0;

  return (
    <div className="wahl mitte" onClick={onZu}>
      <div className="wahl-box hilfe-box tipp-box uebertragen" onClick={(e) => e.stopPropagation()}>
        <h3>📥 Würfe holen</h3>
        {fertig ? (
          <>
            <p className="info"><b>✓ {fertig.neu} Aufnahmen übernommen</b>{fertig.doppelt ? ` · ${fertig.doppelt} waren schon da` : ''}.</p>
            <p className="info klein">Sie stehen jetzt in der Statistik von <b>{ziel}</b>. Tippe auf dem anderen Gerät auf „✓ Ist angekommen“.</p>
            <button className="btn gross an breit" onClick={onZu}>Fertig</button>
          </>
        ) : paket && vorschau ? (
          <>
            <p className="info">Würfe von <b>{paket.name}</b>: {paket.aufnahmen.length} Aufnahmen · {darts(paket)} Darts · {zeitraumText(paket)}</p>
            {gruppe > 0 && <p className="info klein">{gruppe} davon aus Spielen mit anderen (zählen unter „in der Gruppe“).</p>}
            <p className="info"><b>Zu welchem Spieler hier?</b></p>
            <div className="ringwahl umbruch">
              {liste.map((n) => <button key={n} className={'btn' + (ziel === n ? ' an' : '')} onClick={() => setZiel(n)}>{n}</button>)}
            </div>
            <p className="info klein">
              {vorschau.neu ? `${vorschau.neu} neu` : 'Nichts Neues'}{vorschau.doppelt ? ` · ${vorschau.doppelt} schon vorhanden (werden übersprungen)` : ''}
            </p>
            <button className="btn gross an breit" disabled={!vorschau.neu}
              onClick={() => { onUebernehmen(vorschau.liste); setFertig({ neu: vorschau.neu, doppelt: vorschau.doppelt }); }}>
              Übernehmen
            </button>
          </>
        ) : (
          <>
            <div className="kamera">
              <video ref={video} playsInline muted />
              <div className="kamera-rahmen" />
            </div>
            {samml ? (
              <>
                <p className="info"><b>{angekommen(samml)} von {samml.n} Teilen</b> – ruhig weiter draufhalten.</p>
                <div className="teile">{samml.teile.map((t, k) => <span key={k} className={t !== null ? 'da' : ''} />)}</div>
              </>
            ) : <p className="info klein">Halte die Kamera auf den QR-Code am anderen Gerät (Statistik → 📲 Würfe weitergeben).</p>}
            {fehler && <p className="info klein warn-text">{fehler}</p>}
            <button className="btn breit" onClick={() => datei.current?.click()}>Datei wählen</button>
            <input ref={datei} type="file" accept="application/json,.json" hidden onChange={dateiGewaehlt} />
          </>
        )}
        {!fertig && <button className="btn breit" onClick={onZu}>Abbrechen</button>}
      </div>
    </div>
  );
}
