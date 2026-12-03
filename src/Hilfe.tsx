// Hilfe wie in der Film-App:
// - Rundgang: beim allerersten Öffnen ein paar Karten nacheinander, jederzeit überspringbar (Tipps → „Rundgang ansehen").
// - „Was ist neu?": nach einem Update einmal, wenn man den Rundgang schon kennt. Nur für neue Funktionen, die man bemerkt.
// - Einmal-Hinweise: kurze Erklärung beim ersten Öffnen einer Seite.
//
// PFLICHT bei jeder neuen Version mit „Was ist neu?“-Eintrag (geprüft von hilfe.test.ts, läuft vor jedem Hochladen):
// - rundgang: welche Karte(n) die Neuerung erklären – oder 'klein', wenn sie nicht in den Rundgang gehört
//   (Kleinigkeiten, Reparaturen, Feinheiten). Größere Umbauten und neue Bereiche gehören immer in den Rundgang.
// - Die genannte Karte muss dann überarbeitet sein: ihr `stand` muss mindestens die Version des Eintrags haben.
import { useState, type ReactNode } from 'react';

interface HilfeStand { rundgang?: boolean; neuGesehen?: string; einmal?: string[] }
const SCHLUESSEL = 'dart-hilfe';

function stand(): HilfeStand {
  try { return JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') ?? {}; } catch { return {}; }
}
function setzen(s: Partial<HilfeStand>) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ ...stand(), ...s })); } catch { /* egal */ }
}

// ---------------- Was ist neu? (neueste oben, v = Version des Updates) ----------------
export const NEUES: { v: string; titel: string; rundgang: KartenId[] | 'klein'; punkte: ReactNode[] }[] = [
  {
    v: '0.25.0', titel: '📏 Zentimeter-Striche und ehrlichere mm-Werte',
    rundgang: ['eintippen', 'statistik'],
    punkte: [
      <>Auf den Drähten der Scheibe sind jetzt <b>kleine Striche alle 1 cm</b> (echte Scheibe). So kannst du auch in den Singlefeldern genau tippen, obwohl sie auf dem Bildschirm gestaucht sind. Abschalten: Training → 💡 → Zentimeter-Striche.</>,
      <>Die Analyse rechnet jetzt die <b>Ungenauigkeit beim Antippen</b> heraus. Deine mm-Werte werden dadurch etwas kleiner und ehrlicher.</>,
    ],
  },
  {
    v: '0.24.1', titel: '👋 Spieler rausnehmen – jetzt in allen Spielen',
    rundgang: ['spiele'],
    punkte: [<>Auch bei Halve-It, Around the Clock, Bob's 27 und im Doppeltraining: Namen bzw. Karte antippen, bestätigen – die anderen spielen weiter.</>],
  },
  {
    v: '0.24.0', titel: '🎯 Wohin zielen, Verlauf, Finish auf der Scheibe',
    rundgang: ['statistik', 'spiele'],
    punkte: [
      <><b>Statistik → 🎯 Wohin zielen?</b> Mit deiner eigenen Streuung rechnet die App aus, welches Triple dir am meisten Punkte bringt und welche Doppel du am leichtesten triffst.</>,
      <><b>📉 Verlauf deiner Streuung:</b> Normalwurf in mm und Verreißer Woche für Woche.</>,
      <>Bei 501/301 leuchtet im Finish-Bereich der Weg auf der Scheibe kurz nacheinander auf, z. B. T20 – T16 – D8.</>,
      <>Jemand muss gehen? Bei 501 und Cricket den <b>Namen antippen</b> – der Spieler ist raus, die anderen spielen weiter.</>,
    ],
  },
  {
    v: '0.23.0', titel: '🔍 Genauere Wurfanalyse',
    rundgang: ['statistik'],
    punkte: [
      <>Unter jedem Trefferbild steht jetzt <b>So streust du</b>: wie groß dein <b>Normalwurf</b> ist, wie oft dir ein <b>Verreißer</b> passiert und in welche Richtung.</>,
      <>Dazu die <b>Form</b> deiner Streuung und ob sie aus dem <b>Wurf</b> kommt oder vom <b>Hinstellen</b> (der ganze Haufen wandert von Aufnahme zu Aufnahme).</>,
      <>Die Trainer-Tipps richten sich danach. Im Trefferbild sind Verreißer als helle Ringe markiert.</>,
    ],
  },
  {
    v: '0.22.0', titel: '📊 Statistik kürzer',
    rundgang: ['statistik'],
    punkte: [
      <>Das Trefferbild zeigt nur noch deine <b>3 häufigsten Ziele</b>. Darunter tippst du weitere an – oder mit <b>＋ Anderes Ziel</b> jedes Feld als Single, Doppel oder Triple.</>,
    ],
  },
  {
    v: '0.21.0', titel: '📲 Würfe aufs Handy holen',
    rundgang: ['daten'],
    punkte: [
      <>Vom Vereins-Tablet aufs eigene Handy: Auf dem Tablet <b>Statistik → 📲 Würfe weitergeben</b>, auf dem Handy <b>Statistik → 📥 Würfe holen</b> und die Kamera draufhalten.</>,
      <>Es kommen nur die Würfe des gewählten Spielers mit. Beim nächsten Mal bietet das Tablet nur die neuen an, und doppelte übernimmt das Handy nicht.</>,
      <>Geht auch als Datei per Mail, AirDrop oder Quick Share.</>,
    ],
  },
  {
    v: '0.20.0', titel: '🏆 Turniermodus',
    rundgang: ['spiele'],
    punkte: [
      <>Unter <b>Spiele → 🏆 Turnier</b>: Spieler antippen, <b>Jeder gegen jeden</b> oder <b>K.o.-System</b> wählen, auslosen – fertig. Die App zeigt, wer jetzt dran ist und wer danach.</>,
      <>Jede Partie ist ein normales 501. Am Ende trägt die App das Ergebnis selbst ein und führt Tabelle oder Turnierbaum. Zum Schluss gibt es eine Siegerehrung.</>,
      <>Normale Spiele gehen jetzt mit <b>bis zu 6 Spielern</b>.</>,
    ],
  },
  {
    v: '0.19.0', titel: 'Trainer schaut aufs Trefferbild',
    rundgang: ['training'],
    punkte: [
      <>Nach einem Fokus zählt der Trainer nicht mehr nur Treffer: Er sieht auch, ob deine Darts <b>näher am Ziel</b>, <b>enger zusammen</b> oder <b>in der richtigen Richtung</b> liegen – z. B. „vorher 12 mm zu tief, jetzt nur noch 4 mm“.</>,
      <>Während des Fokus siehst du unter dem Tipp einen <b>Zwischenstand</b>, z. B. „Abstand 8 mm · vorher 13 mm“.</>,
      <>Hat ein Tipp nicht geholfen, kommt beim nächsten Mal ein <b>anderer Ansatz</b> – keine Wiederholungen mehr.</>,
    ],
  },
  {
    v: '0.18.0', titel: '501: Darts und Doppelquote',
    rundgang: 'klein',
    punkte: [
      <>Auf der Spielerkarte steht jetzt klein, wie viele <b>Darts</b> du im Leg geworfen hast und deine <b>Doppelquote</b> im Spiel, z. B. „12 Darts · Doppel 1/4“.</>,
      <>Allein gespielt ist die Karte jetzt aufgeräumter: Name und Rest oben, darunter Average und letzte Aufnahmen.</>,
    ],
  },
  {
    v: '0.17.0', titel: 'Scheibe und Spielstand wieder zusammen',
    rundgang: ['spiele'],
    punkte: [
      <>In den Spielen siehst du wieder <b>Scheibe und Spielstand auf einer Seite</b> – wie vorher. Der Average und die letzten drei Aufnahmen bei 501/301 bleiben.</>,
      <>Vertippt? Mit <b>↶ Zurück</b> unten nimmst du Dart für Dart zurück, auch über mehrere Aufnahmen und Spieler hinweg.</>,
    ],
  },
  {
    v: '0.16.1', titel: 'App weitergeben',
    rundgang: 'klein',
    punkte: [
      <>Unter <b>Tipps</b> ganz unten gibt es jetzt einen <b>QR-Code</b>: Mitspieler scannen ihn mit der Kamera und haben die App.</>,
    ],
  },
  {
    v: '0.16.0', titel: '⏱ Timer im Training',
    rundgang: ['training'],
    punkte: [
      <>Im Training und in den Übungen oben neben den Dart-Feldern auf <b>⏱</b> tippen: <b>5, 10 oder 15 Minuten</b>. Ohne Timer läuft alles wie bisher.</>,
      <>Nochmal auf die Zeit tippen: <b>anhalten</b>, weiter oder beenden.</>,
      <>Ist die Zeit um, piept es, und du siehst, wie viele Darts du geworfen und wie oft du getroffen hast. Dann direkt <b>neues Ziel</b> wählen und die nächste Runde starten.</>,
    ],
  },
  {
    v: '0.15.0', titel: '501: mehr auf einen Blick',
    rundgang: 'klein',
    punkte: [
      <>Unter dem Rest steht jetzt der <b>Average im Leg</b> und – bei Best of – der <b>Average im ganzen Spiel</b>.</>,
      <>Darunter die <b>letzten drei Aufnahmen</b>, die neueste vorne.</>,
      <>Nach 🎯 siehst du <b>nur noch die Scheibe</b>, über den ganzen Bildschirm. Oben links ↶ nimmt den letzten Dart zurück, oben rechts 📋 zeigt den Spielstand. Abpraller: einfach neben die Scheibe tippen.</>,
    ],
  },
  {
    v: '0.14.0', titel: 'Im Spiel: nur der Spielstand',
    rundgang: ['spiele'],
    punkte: [
      <>In allen Spielen und auf allen Geräten zeigt der Bildschirm jetzt nur den <b>Spielstand</b> – groß und gut lesbar.</>,
      <>Zum Werfen oben rechts auf <b>🎯</b> tippen: Die Scheibe wird so groß wie möglich. Nach der Aufnahme kommt der Spielstand von selbst zurück, mit <b>📋</b> auch vorher.</>,
    ],
  },
  {
    v: '0.13.0', titel: 'iPad: Tabelle groß, Scheibe auf Knopfdruck',
    rundgang: ['spiele'],
    punkte: [
      <>Auf dem <b>iPad quer</b> ist in den Spielen die <b>Tabelle groß</b>, solange keiner wirft – gut lesbar auch aus der Entfernung. Mit <b>🎯 Scheibe öffnen</b> wird die Scheibe groß; nach der Aufnahme kommt die Tabelle von selbst zurück. Mit <b>📋 Tabelle groß</b> kannst du jederzeit zurückschalten.</>,
    ],
  },
  {
    v: '0.12.0', titel: '🏆 Bestenliste',
    rundgang: ['statistik'],
    punkte: [
      <>In der <b>Statistik</b> oben auf <b>🏆 Bestenliste</b> tippen: die <b>Top 10</b> aller Spieler auf diesem Gerät – bei 501 und 301 bester Average (je Leg) und beste Doppelquote (je Spieltag), bei Cricket die wenigsten Darts, bei Halve-It die höchste Punktzahl. Mit Name und Datum.</>,
    ],
  },
  {
    v: '0.11.0', titel: 'Mehr aus deinen 501-Spielen',
    rundgang: ['statistik'],
    punkte: [
      <>In der <b>Statistik</b> bei 501 neu: <b>Average der ersten 9 Darts</b>, wie oft eine Aufnahme beim Punkten <b>unter 40</b> bleibt, deine <b>Checkout-Quote</b> nach Rest (2–40, 41–100, 101–170) und welche <b>Doppel</b> du im Spiel triffst – mit Hinweis, wenn eines deutlich besser oder schlechter läuft.</>,
      <>Cricket zählt nicht mehr in Trefferquoten und Tipps – da weiß die App nie, wohin du gerade zielst.</>,
    ],
  },
  {
    v: '0.10.1', titel: 'Darts aufs Doppel',
    rundgang: ['spiele'],
    punkte: [
      <>Bei 501 fragt die App nach einer Aufnahme, in der du ausmachen konntest: <b>Wie viele Darts gingen aufs Doppel?</b> Gelb ist ihre Schätzung – stimmt sie, wirf einfach weiter. So wird deine <b>Doppelquote</b> genau.</>,
    ],
  },
  {
    v: '0.10.0', titel: 'Der Trainer schaut genauer hin',
    rundgang: ['training', 'statistik'],
    punkte: [
      <>Die App unterscheidet jetzt: Liegen deine Darts <b>eng, aber versetzt</b> (dann nur Stand oder Griff anpassen) oder <b>weit gestreut</b> (dann geht es um einen gleichmäßigen Ablauf)? Dazu: streust du eher in der Höhe oder zur Seite – und <b>welche Doppel</b> passen deshalb zu dir.</>,
      <>Neu sind auch Hinweise zu deinem <b>1., 2. und 3. Dart</b>, zu Fehlwürfen und dazu, ob du am Anfang Einwerfen brauchst oder gegen Ende nachlässt. Bei jedem Tipp steht, <b>woran die App das sieht</b>.</>,
      <>Im Zieltraining <b>ruft dir der Trainer ab und zu etwas zu</b> – z. B. wenn die letzten Aufnahmen alle tief gehen – oder gibt dir einen Punkt für die nächsten 5 Aufnahmen und sagt danach, ob es geholfen hat. Abschalten unter 💡.</>,
      <>Die Tipps stützen sich jetzt auf Ratgeber von Dart-Trainern. Dabei wurde ein Fehler behoben: Zu früh losgelassen geht der Dart <b>hoch</b>, zu spät <b>tief</b>.</>,
    ],
  },
  {
    v: '0.9.0', titel: 'Allein oder in der Gruppe',
    rundgang: ['statistik'],
    punkte: [
      <>In der <b>Statistik</b> wählst du oben <b>Alle · Allein · In der Gruppe</b>. So siehst du, wie du im Training wirfst und wie in Spielen mit anderen.</>,
      <>Allein = Training und Spiele allein oder gegen den Computer. Gruppe = Spiele mit mindestens einem anderen Spieler. Gilt auch für alle bisherigen Würfe.</>,
    ],
  },
  {
    v: '0.8.7', titel: 'Scheibe mit zwei Fingern zoomen',
    rundgang: ['eintippen'],
    punkte: [
      <>Zieh die Scheibe mit <b>zwei Fingern auf und zu</b> und verschieb sie – wie bei Fotos. Ganz zuziehen zeigt wieder die ganze Scheibe.</>,
      <>Ein Dart zählt jetzt, sobald du den Finger <b>loslässt</b>. Die Lupe 🔍 braucht es dafür nicht mehr.</>,
    ],
  },
  {
    v: '0.8.1', titel: 'Reihenfolge ändern',
    rundgang: 'klein',
    punkte: [
      <>Vor dem Spiel kannst du die Spieler mit <b>↑ ↓</b> umsortieren – z. B. nach dem Ausbullen: Wer gewinnt, kommt nach oben und fängt an.</>,
    ],
  },
  {
    v: '0.8.0', titel: 'Ansage bei 501',
    rundgang: ['spiele'],
    punkte: [
      <>Bei <b>501/301</b> kannst du eine <b>Ansage</b> einschalten (Deutsch oder Englisch): Nach jeder Aufnahme sagt die App die Punkte – und im Finish-Bereich z. B. „Alex, you require 32“.</>,
      <>In den Spielen gibt es <b>keine Zielauswahl</b> mehr – Ziele wählst du nur noch im Training. So bleibt dein Trefferbild sauber.</>,
      <>Liga: Ist die verbundene Liga von jemand anderem, fragt die App einmal, <b>wem sie gehört</b>, und legt dafür einen eigenen Spieler an.</>,
    ],
  },
  {
    v: '0.7.0', titel: 'Spieler wechseln – überall',
    rundgang: ['wer'],
    punkte: [
      <>Auch in <b>Statistik</b> und <b>Liga</b> steht oben <b>Es wirft: …</b> – so schaust du schnell die Statistik von jemand anderem an.</>,
      <>Die <b>Liga</b> gehört jetzt zum Spieler: Mehrere Ligaspieler auf einem Gerät haben jeweils ihre eigene Liga, ihre Spieltage und ihren Plan.</>,
    ],
  },
  {
    v: '0.6.0', titel: 'Genau tippen lohnt sich',
    rundgang: ['eintippen', 'statistik'],
    punkte: [
      <>Die App merkt sich jetzt, <b>wo genau</b> du ins Feld tippst. Tippe den Dart möglichst an die Stelle, wo er steckt.</>,
      <>In der <b>Statistik</b> siehst du bei Triple, Doppel und Bull ein kleines Bild mit allen Darts, deinem <b>mittleren Treffpunkt</b> und wie weit du streust – z. B. „im Schnitt 6 mm zu tief“.</>,
      <>Neue Versionen kommen jetzt <b>von selbst</b>: Die App lädt kurz neu, sobald es ein Update gibt.</>,
    ],
  },
  {
    v: '0.5.0', titel: 'Mehrere Spieler und geführtes Training',
    rundgang: ['wer', 'training'],
    punkte: [
      <>Oben bei Training und Spiele: <b>Es wirft: …</b> – tippe drauf, um zu wählen, wer wirft, oder neue Spieler anzulegen. Jeder hat seine eigene Statistik. Mit ✎ machst du aus „Ich“ deinen Namen, die bisherigen Würfe gehen mit.</>,
      <>Im Reiter Training steht ein <b>Trainingsvorschlag</b> aus deinem Trefferbild: welches Ziel, worauf du achten sollst – und nach 10 Aufnahmen der Vergleich mit vorher.</>,
    ],
  },
  {
    v: '0.4.0', titel: '1., 2. und 3. Dart',
    rundgang: ['eintippen'],
    punkte: [
      <>Die Felder oben sind jetzt nummeriert. Tippe die Darts <b>in der Reihenfolge</b> ein, wie du geworfen hast.</>,
      <>In der <b>Statistik</b> siehst du je Ziel, wie oft dein 1., 2. und 3. Dart trifft – und ob du nach einem Treffer öfter triffst.</>,
    ],
  },
  {
    v: '0.3.0', titel: 'Bullseye und mehr',
    rundgang: 'klein',
    punkte: [
      <>Beim <b>＋</b> gibt es jetzt <b>Bull</b> (unter Single: 25 und 50 zählen) und <b>Bullseye</b> (unter Doppel: nur 50 zählt).</>,
      <>Gehst du mitten in einer Aufnahme über den <b>← Zurückpfeil</b> raus, sind die getippten Darts beim Zurückkommen noch da.</>,
    ],
  },
];
const NEUSTE = NEUES[0].v;

const zahl = (v: string) => v.split('.').map(Number);
function neuer(a: string, b: string) {
  const x = zahl(a); const y = zahl(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

// ---------------- Rundgang ----------------
export type KartenId = 'willkommen' | 'eintippen' | 'training' | 'wer' | 'spiele' | 'liga' | 'statistik' | 'daten';
/** stand = Version, in der die Karte zuletzt überarbeitet wurde. */
export const KARTEN: { id: KartenId; stand: string; icon: string; titel: string; text: ReactNode }[] = [
  {
    id: 'willkommen', stand: '0.3.0', icon: '🎯', titel: 'Willkommen!',
    text: <>Hier trainierst du Steeldarts und siehst, wo du dich verbesserst. Unten wechselst du zwischen den Bereichen <b>Training</b>, <b>Spiele</b>, <b>Liga</b>, <b>Statistik</b> und <b>Tipps</b>.</>,
  },
  {
    id: 'eintippen', stand: '0.25.0', icon: '👆', titel: 'Darts eintippen',
    text: <>Nach jedem Wurf tippst du auf der Scheibe an, <b>wo der Dart steckt</b> – möglichst genau an die Stelle und der Reihe nach, wie geworfen (Felder 1., 2., 3.). Daneben? Tippe außen in den grauen Rand. Ein Dart zählt, sobald du loslässt. Zum genauen Tippen ziehst du die Scheibe mit <b>zwei Fingern</b> auf. Die kleinen Striche auf den Drähten zeigen je 1 cm auf der echten Scheibe. <b>↶ Zurück</b> nimmt den letzten Dart zurück, ein Tipp auf ein Feld oben ändert ihn.</>,
  },
  {
    id: 'training', stand: '0.19.0', icon: '🏋️', titel: 'Training',
    text: <><b>Zieltraining</b>: Ziel wählen und werfen – die App merkt sich, wo deine Darts landen. Während du wirfst, <b>ruft dir der Trainer ab und zu etwas zu</b> und schaut dabei auch, ob deine Darts näher ans Ziel rücken, und sobald er dein Wurfbild kennt, macht er oben einen <b>Trainingsvorschlag</b>. Dazu Doppeltraining, Around the Clock und Bob's 27. Mit <b>⏱</b> stellst du einen Timer auf 5, 10 oder 15 Minuten – anhalten geht auch.</>,
  },
  {
    id: 'wer', stand: '0.7.0', icon: '👥', titel: 'Wer wirft?',
    text: <>Oben in Training, Spiele, Liga und Statistik steht <b>Es wirft: …</b>. Tippe drauf, um den Spieler zu wechseln oder neue anzulegen – praktisch, wenn mehrere ein Gerät nutzen. Jeder hat seine eigene Statistik und seine eigene Liga.</>,
  },
  {
    id: 'spiele', stand: '0.24.1', icon: '🎮', titel: 'Spiele',
    text: <>501/301, Cricket und Halve-It – allein, mit bis zu 6 Spielern oder bei 501 gegen den <b>Computer</b>. Seid ihr viele, macht <b>🏆 Turnier</b> die Paarungen und führt die Tabelle. Die App rechnet mit und schlägt den Checkout-Weg vor – im Finish-Bereich leuchtet er kurz auf der Scheibe auf. Muss jemand gehen, tippst du auf seinen Namen: Er ist raus, die anderen spielen weiter. Bei 501 sagt sie auf Wunsch die Punkte an („you require 32“). Ziele wählst du nur im Training – im Spiel zählt einfach, wo der Dart steckt. Konntest du ausmachen, fragt sie kurz, <b>wie viele Darts aufs Doppel</b> gingen – für eine ehrliche Doppelquote. Bei 501/301 stehen unter dem Rest der Average und die letzten drei Aufnahmen. Mit <b>↶ Zurück</b> nimmst du Dart für Dart zurück – auch über mehrere Aufnahmen.</>,
  },
  {
    id: 'liga', stand: '0.7.0', icon: '🏆', titel: 'Liga',
    text: <>Spielst du in einer Liga? Verbinde die App mit deiner Liga (Bayerischer Dart-Verband) oder trag Spieltage selbst ein. Dann bekommst du einen Plan bis zum nächsten Spieltag.</>,
  },
  {
    id: 'statistik', stand: '0.25.0', icon: '📊', titel: 'Statistik und 💡',
    text: <>Die <b>Statistik</b> zeigt Average, Doppelquote, Checkout-Quote, deine Doppel im Spiel und dein Trefferbild für deine 3 häufigsten Ziele (weitere Ziele tippst du darunter an). Unter <b>So streust du</b> trennt die App deinen Normalwurf von Verreißern und zeigt, ob die Streuung aus dem Wurf oder vom Hinstellen kommt. <b>🎯 Wohin zielen?</b> rechnet mit deiner Streuung aus, welches Triple und welche Doppel sich für dich lohnen, und <b>📉 Verlauf</b> zeigt Woche für Woche, ob du enger wirfst – oben wählst du <b>Alle</b>, <b>Allein</b> oder <b>In der Gruppe</b>. Darunter steht, <b>was dem Trainer auffällt</b>: ob deine Darts eng oder gestreut liegen, welche Doppel zu dir passen, wie dein 3. Dart ist – jeweils mit Grund und was du probieren kannst. Leuchtet die <b>💡</b>, gibt es einen neuen Hinweis. Oben unter <b>🏆 Bestenliste</b> stehen die Top 10 aller Spieler für 501, 301, Cricket und Halve-It.</>,
  },
  {
    id: 'daten', stand: '0.21.0', icon: '💾', titel: 'Deine Daten',
    text: <>Alles bleibt nur auf diesem Gerät, ohne Anmeldung. Unter <b>Statistik → Als Datei sichern</b> machst du ab und zu eine Sicherung. Würfe von einem anderen Gerät (z. B. dem Vereins-Tablet) holst du mit <b>📲 Würfe weitergeben</b> dort und <b>📥 Würfe holen</b> hier – per QR-Code und Kamera. Den Rundgang findest du wieder unter <b>Tipps</b>.</>,
  },
];

export function Rundgang({ onFertig }: { onFertig: () => void }) {
  const [i, setI] = useState(0);
  const k = KARTEN[i];
  const letzte = i === KARTEN.length - 1;
  const fertig = () => { setzen({ rundgang: true, neuGesehen: NEUSTE }); onFertig(); };
  return (
    <div className="wahl mitte">
      <div className="wahl-box hilfe-box">
        <div className="hilfe-icon" aria-hidden="true">{k.icon}</div>
        <h3>{k.titel}</h3>
        <p>{k.text}</p>
        <p className="hilfe-punkte" aria-label={`Schritt ${i + 1} von ${KARTEN.length}`}>
          {KARTEN.map((_, j) => (
            <button key={j} className={j === i ? 'an' : ''} onClick={() => setI(j)} aria-label={`Zu Schritt ${j + 1}`}><span /></button>
          ))}
        </p>
        {i > 0 && <button className="hilfe-ueberspringen" onClick={fertig}>Rundgang überspringen</button>}
        <div className="hilfe-knoepfe">
          {i === 0
            ? <button className="btn" onClick={fertig}>Überspringen</button>
            : <button className="btn" onClick={() => setI(i - 1)}>← Zurück</button>}
          <button className="btn an" onClick={() => (letzte ? fertig() : setI(i + 1))}>{letzte ? 'Los geht’s' : 'Weiter'}</button>
        </div>
      </div>
    </div>
  );
}

function WasIstNeu({ liste, onFertig }: { liste: typeof NEUES; onFertig: () => void }) {
  return (
    <div className="wahl mitte">
      <div className="wahl-box hilfe-box tipp-box">
        <h3>Was ist neu?</h3>
        {liste.map((n) => (
          <div key={n.v}>
            <h4>{n.titel}</h4>
            <ul>{n.punkte.map((p, j) => <li key={j}>{p}</li>)}</ul>
          </div>
        ))}
        <button className="btn an gross" style={{ width: '100%', marginTop: 10 }} onClick={() => { setzen({ neuGesehen: NEUSTE }); onFertig(); }}>
          Alles klar
        </button>
      </div>
    </div>
  );
}

/** Beim Start: Rundgang (wer neu ist) oder „Was ist neu?" (nach einem Update). */
export function StartHilfe() {
  const [s] = useState(stand);
  const [zu, setZu] = useState(false);
  if (zu) return null;
  if (!s.rundgang) return <Rundgang onFertig={() => setZu(true)} />;
  const liste = NEUES.filter((n) => !s.neuGesehen || neuer(n.v, s.neuGesehen));
  if (!liste.length) return null;
  return <WasIstNeu liste={liste} onFertig={() => setZu(true)} />;
}

// ---------------- Einmal-Hinweise ----------------
export function einmalGesehen(name: string): boolean {
  return (stand().einmal ?? []).includes(name);
}
export function einmalMerken(name: string) {
  const e = stand().einmal ?? [];
  if (!e.includes(name)) setzen({ einmal: [...e, name] });
}

/** Kurze Erklärung in einem Fenster mit „Alles klar". */
export function Erklaerung({ titel, children, onZu, knopf = 'Alles klar' }: { titel: string; children: ReactNode; onZu: () => void; knopf?: string }) {
  return (
    <div className="wahl mitte" onClick={onZu}>
      <div className="wahl-box hilfe-box tipp-box" onClick={(e) => e.stopPropagation()}>
        <h3>{titel}</h3>
        {children}
        <button className="btn an gross" style={{ width: '100%', marginTop: 10 }} onClick={onZu}>{knopf}</button>
      </div>
    </div>
  );
}
