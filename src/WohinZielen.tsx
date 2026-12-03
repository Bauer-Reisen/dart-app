// Karte „Wohin zielen?“ in der Statistik: Rechnung mit der eigenen Streuung (siehe zielen.ts).
import { useMemo, useState } from 'react';
import type { Dart } from './speicher';
import { MIN_MODELL, empfehlung, fazit, feinText, komma, modell, prozent } from './zielen';

export function WohinZielen({ darts }: { darts: Dart[] }) {
  const [mehr, setMehr] = useState(false);
  const m = useMemo(() => modell(darts), [darts.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const e = useMemo(() => (m ? empfehlung(m) : null), [m]);
  const getippt = darts.filter((d) => d.p && !d.frei && d.ziel.ring !== 'S').length;

  if (!m || !e) {
    if (getippt < 10) return null;
    return (
      <div className="karte">
        <div className="karte-kopf"><strong>🎯 Wohin zielen?</strong></div>
        <p className="info klein">Sobald mindestens {MIN_MODELL} getippte Darts auf Triple, Doppel oder Bull da sind (je Ziel mindestens 20), rechnet die App mit deiner Streuung aus, wohin sich das Zielen für dich lohnt. Bisher: {getippt}.</p>
      </div>
    );
  }

  const top = e.triples.slice(0, 4);
  if (!top.some((t) => t.seg === 20)) top.push(e.triples.find((t) => t.seg === 20)!);
  const doppel = e.doppel.slice(0, 5);
  const name = (seg: number) => (seg === 25 ? 'Bull' : `D${seg}`);

  return (
    <div className="karte zielen">
      <div className="karte-kopf"><strong>🎯 Wohin zielen?</strong><span>mit deiner Streuung</span></div>
      <p className="info">{fazit(e)}</p>
      <p className="info klein">Punkte pro Dart, wenn du dorthin zielst:</p>
      <div className="zielen-liste">
        {top.map((t, i) => <span key={t.seg} className={i === 0 ? 'an' : ''}>T{t.seg} <b>{komma(t.punkte)}</b></span>)}
        <span>Bull <b>{komma(e.bull)}</b></span>
      </div>
      {e.feinschliff && (
        <p className="info klein">Noch etwas besser: bei T{e.feinschliff.seg} {feinText(e.feinschliff)} zielen ({komma(e.feinschliff.punkte)} Punkte pro Dart).</p>
      )}
      <p className="info klein">Deine leichtesten Doppel (so oft triffst du, wenn du genau draufzielst):</p>
      <div className="zielen-liste">
        {doppel.map((d) => <span key={d.seg}>{name(d.seg)} <b>{prozent(d.quote)}</b></span>)}
      </div>
      {mehr ? (
        <>
          <p className="info klein">Alle Doppel:</p>
          <div className="zielen-liste klein">
            {e.doppel.map((d) => <span key={d.seg}>{name(d.seg)} <b>{prozent(d.quote)}</b></span>)}
          </div>
          <p className="info klein">
            Gerechnet aus {m.n} getippten Darts: Normalwurf etwa ±{Math.round(m.sx)} mm zur Seite und ±{Math.round(m.sy)} mm in der Höhe,
            {' '}{Math.round(m.anteil * 100)} % Verreißer (so, wie sie bei dir wirklich lagen). Für jedes Feld spielt die App 1.500 Würfe auf einer echten Scheibe durch.
            Annahme: Im Schnitt triffst du dort, wo du hinzielst. Weil Antippen nur ungefähr genau ist, sind kleine Unterschiede (unter 1 Punkt) nicht sicher.
          </p>
          <button className="btn breit" onClick={() => setMehr(false)}>Weniger</button>
        </>
      ) : <button className="btn breit" onClick={() => setMehr(true)}>Alle Doppel und wie gerechnet wird</button>}
    </div>
  );
}
