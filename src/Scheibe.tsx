import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CM_STRICHE, ORDER, RADIUS, bildschirmRadius, stricheAn, hitAt, hitPath, polar, sector, segAngle, zielPath,
  type Hit, type Ziel,
} from './board';

const FARBE = {
  dunkel: '#1c1c1c',
  hell: '#efe3c2',
  rot: '#d0352d',
  gruen: '#178a4a',
  daneben: '#2a2a2a',
};

interface Props {
  ziel: Ziel;
  flash: { hit: Hit; key: number; punkt?: [number, number] } | null;
  /** punkt = getippte Stelle in Bildschirm-Koordinaten der Scheibe */
  onHit: (h: Hit, punkt: [number, number]) => void;
  /** Finish-Weg: Die Felder leuchten nacheinander kurz auf (neuer key = neu abspielen). */
  vorschau?: { key: string; ziele: Ziel[] } | null;
}

const VORSCHAU_MS = 650; // so lange leuchtet jedes Feld des Finish-Wegs

/** Sichtbarer Ausschnitt: Mitte und Größe in Scheiben-Einheiten. */
interface Ansicht { cx: number; cy: number; w: number; h: number }

const GANZ: Ansicht = { cx: 0, cy: 0, w: 400, h: 400 };
const MIN_W = 90;       // weiter rein geht es nicht
const RAND = 220;       // so weit darf die Mitte von der Scheibenmitte weg

const vbText = (a: Ansicht) =>
  `${(a.cx - a.w / 2).toFixed(1)} ${(a.cy - a.h / 2).toFixed(1)} ${a.w.toFixed(1)} ${a.h.toFixed(1)}`;

export function Scheibe({ ziel, flash, onHit, vorschau }: Props) {
  // Finish-Weg nacheinander aufleuchten lassen, danach steht wieder nur das erste Ziel
  const [schritt, setSchritt] = useState(-1);
  const vKey = vorschau && vorschau.ziele.length >= 2 ? vorschau.key : null;
  useEffect(() => {
    if (!vKey || !vorschau) { setSchritt(-1); return; }
    const n = vorschau.ziele.length;
    const timer = [...Array(n + 1)].map((_, i) => setTimeout(() => setSchritt(i < n ? i : -1), 250 + i * VORSCHAU_MS));
    return () => { timer.forEach(clearTimeout); setSchritt(-1); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vKey]);
  const leuchtet = schritt >= 0 && vorschau ? vorschau.ziele[schritt] : null;

  const g = useRef<SVGGElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const rot = 0; // nie drehen: die Scheibe sieht immer aus wie in echt

  const felder = useMemo(() => {
    const out: JSX.Element[] = [];
    ORDER.forEach((seg, i) => {
      const a = i * 18;
      const a0 = a - 9;
      const a1 = a + 9;
      const gerade = i % 2 === 0;
      const single = gerade ? FARBE.dunkel : FARBE.hell;
      const ring = gerade ? FARBE.rot : FARBE.gruen;
      out.push(
        <path key={`m${seg}`} d={sector(RADIUS.D, RADIUS.MISS, a0, a1)} fill={FARBE.daneben} stroke="#3a3a3a" strokeWidth={0.6} />,
        <path key={`si${seg}`} d={sector(RADIUS.SB, RADIUS.SI, a0, a1)} fill={single} />,
        <path key={`t${seg}`} d={sector(RADIUS.SI, RADIUS.T, a0, a1)} fill={ring} />,
        <path key={`so${seg}`} d={sector(RADIUS.T, RADIUS.SO, a0, a1)} fill={single} />,
        <path key={`d${seg}`} d={sector(RADIUS.SO, RADIUS.D, a0, a1)} fill={ring} />,
      );
    });
    return out;
  }, []);

  // Zentimeter-Striche: kleine Querstriche auf den Drähten, je 1 cm echte Scheibe
  const [striche, setStriche] = useState(stricheAn);
  useEffect(() => {
    const f = () => setStriche(stricheAn());
    window.addEventListener('dart-striche', f);
    return () => window.removeEventListener('dart-striche', f);
  }, []);
  const cm = useMemo(() => {
    if (!striche) return null;
    let d = '';
    for (let i = 0; i < 20; i++) {
      const a = i * 18 - 9;
      for (const e of CM_STRICHE) {
        const r = bildschirmRadius(e);
        const [x0, y0] = polar(r, a - 2);
        const [x1, y1] = polar(r, a + 2);
        d += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
      }
    }
    return <path d={d} className="cm-striche" />;
  }, [striche]);

  const zahlen = ORDER.map((seg) => {
    const [x, y] = polar((RADIUS.D + RADIUS.MISS) / 2, segAngle(seg));
    return (
      <text
        key={`z${seg}`} x={x} y={y}
        transform={`rotate(${-rot} ${x} ${y})`}
        className="zahl"
      >
        {seg}
      </text>
    );
  });

  // Ausschnitt aus Zwei-Finger-Zoom; null = ganze Scheibe. Bleibt nach jedem Dart stehen.
  const [eigen, setEigen] = useState<Ansicht | null>(null);
  const ansicht = eigen ?? GANZ;

  // Ein Finger tippt (zählt beim Loslassen), zwei Finger ziehen auf/zu und verschieben.
  const finger = useRef(new Map<number, [number, number]>());
  const offen = useRef<{ id: number; p: [number, number] } | null>(null);
  const geste = useRef<{ ansicht: Ansicht; abstand: number; punkt: [number, number]; mitte: [number, number]; proPx: number } | null>(null);
  const mehrfinger = useRef(false);

  function scheibenPunkt(x: number, y: number): [number, number] | null {
    const m = g.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(x, y).matrixTransform(m.inverse());
    return [p.x, p.y];
  }

  function zweiFinger(): { mitte: [number, number]; abstand: number } {
    const [a, b] = [...finger.current.values()];
    return { mitte: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], abstand: Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])) };
  }

  function gesteStarten() {
    const { mitte, abstand } = zweiFinger();
    const punkt = scheibenPunkt(mitte[0], mitte[1]);
    const m = g.current?.getScreenCTM();
    if (!punkt || !m) return;
    geste.current = { ansicht, abstand, punkt, mitte, proPx: 1 / m.a };
  }

  function down(e: React.PointerEvent<SVGSVGElement>) {
    e.preventDefault();
    try { svg.current?.setPointerCapture(e.pointerId); } catch { /* egal */ }
    finger.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (finger.current.size === 1) {
      mehrfinger.current = false;
      const p = scheibenPunkt(e.clientX, e.clientY);
      offen.current = p ? { id: e.pointerId, p } : null;
    } else {
      offen.current = null; // zweiter Finger: kein Dart, sondern zoomen/verschieben
      mehrfinger.current = true;
      if (finger.current.size === 2) gesteStarten();
    }
  }

  function move(e: React.PointerEvent<SVGSVGElement>) {
    if (!finger.current.has(e.pointerId)) return;
    finger.current.set(e.pointerId, [e.clientX, e.clientY]);
    const st = geste.current;
    const el = svg.current;
    if (finger.current.size !== 2 || !st || !el) return;
    const { mitte, abstand } = zweiFinger();
    // neue Größe: Finger auseinander = näher ran
    const w = Math.min(GANZ.w, Math.max(MIN_W, st.ansicht.w * (st.abstand / abstand)));
    const faktor = w / st.ansicht.w;
    const h = st.ansicht.h * faktor;
    const proPx = st.proPx * faktor;
    // der Punkt unter den Fingern bleibt unter den Fingern
    const r = el.getBoundingClientRect();
    const sx = r.left + r.width / 2;
    const sy = r.top + r.height / 2;
    const grenze = (v: number) => Math.max(-RAND, Math.min(RAND, v));
    const cx = grenze(st.punkt[0] - (mitte[0] - sx) * proPx);
    const cy = grenze(st.punkt[1] - (mitte[1] - sy) * proPx);
    setEigen(w >= GANZ.w ? GANZ : { cx, cy, w, h }); // ganz rausgezogen: wieder die ganze Scheibe
  }

  function up(e: React.PointerEvent<SVGSVGElement>) {
    finger.current.delete(e.pointerId);
    if (finger.current.size === 2) gesteStarten();
    else geste.current = null;
    const o = offen.current;
    if (e.type === 'pointerup' && o && o.id === e.pointerId && !mehrfinger.current) onHit(hitAt(o.p[0], o.p[1]), o.p);
    if (o?.id === e.pointerId) offen.current = null;
  }

  const fp = flash ? hitPath(flash.hit) : null;

  return (
    <svg ref={svg} className="board" viewBox={vbText(ansicht)} preserveAspectRatio="xMidYMid meet"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <g ref={g} transform={`rotate(${rot})`}>
        {/* alles außerhalb der Scheibe zählt als "daneben" */}
        <rect x={-2000} y={-2000} width={4000} height={4000} fill="transparent" />
        {felder}
        {cm}
        <circle r={RADIUS.SB} fill={FARBE.gruen} />
        <circle r={RADIUS.DB} fill={FARBE.rot} />
        {!leuchtet && <path d={zielPath(ziel)} className="zielrand" />}
        {leuchtet && <path key={schritt} d={zielPath(leuchtet)} className="vorschau-feld" />}
        {fp && <path key={flash!.key} d={fp} className="flash" fillRule="evenodd" />}
        {flash?.punkt && <circle key={'p' + flash.key} cx={flash.punkt[0]} cy={flash.punkt[1]} r={4} className="tipp-punkt" />}
        {zahlen}
      </g>
    </svg>
  );
}
