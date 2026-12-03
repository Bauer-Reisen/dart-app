// Karte „Verlauf deiner Streuung“: Normalwurf (mm) und Verreißer je Woche.
import { useMemo } from 'react';
import type { Dart } from './speicher';
import { MIN_WOCHE, streuVerlauf, verlaufText } from './streuverlauf';

const datum = (t: number) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });

export function StreuVerlauf({ darts }: { darts: Dart[] }) {
  const wochen = useMemo(() => streuVerlauf(darts).slice(-10), [darts.length]); // eslint-disable-line react-hooks/exhaustive-deps
  if (wochen.length < 2) return null;
  const max = Math.max(...wochen.map((w) => w.kern), 10);
  const text = verlaufText(wochen);
  return (
    <div className="karte verlauf-mm">
      <div className="karte-kopf"><strong>📉 Verlauf deiner Streuung</strong><span>je Woche</span></div>
      {text && <p className="info">{text}</p>}
      <div className="vm-tabelle">
        <span className="vm-kopf">Woche ab</span><span className="vm-kopf">Normalwurf</span><span className="vm-kopf">Verreißer</span>
        {wochen.map((w) => (
          <div className="vm-zeile" key={w.start}>
            <span>{datum(w.start)}</span>
            <span className="vm-balken"><i style={{ width: `${(w.kern / max) * 100}%` }} /><b>{Math.round(w.kern)} mm</b></span>
            <span>{Math.round(w.anteil * 100)} %</span>
          </div>
        ))}
      </div>
      <p className="info klein">Normalwurf = Radius, in dem 2 von 3 normalen Darts um deinen Treffpunkt liegen – kürzer ist besser. Alle Triple, Doppel und Bull zusammen, nur Wochen mit mindestens {MIN_WOCHE} getippten Darts. Unterschiede unter 2 mm sind Tipp-Genauigkeit.</p>
    </div>
  );
}
