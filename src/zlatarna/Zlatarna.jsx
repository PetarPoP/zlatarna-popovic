import { useEffect, useRef, useState } from 'react';
import AnimatedText from './AnimatedText.jsx';
import Booking from './Booking.jsx';
import OpenNow from './OpenNow.jsx';
import PhotoEngraving from './PhotoEngraving.jsx';
import StonePicker from './StonePicker.jsx';
import TextEngraving from './TextEngraving.jsx';
import { NAME, SHOW_GALLERY, menu, services } from './content.js';
import { ContentContext, useContent } from './content-context.js';
import { mountScene } from './scene.js';
import './zlatarna.css';

// Size, height and tilt of the pieces in the row. They only set its rhythm and repeat after six.
const RHYTHM = [
  { size: 1.1, shift: -0.03, tilt: 2 },
  { size: 0.98, shift: 0.05, tilt: 2 },
  { size: 1.1, shift: -0.02, tilt: -2 },
  { size: 1.1, shift: 0.04, tilt: 2 },
  { size: 0.96, shift: -0.04, tilt: -2 },
  { size: 0.98, shift: 0.02, tilt: 2 },
];

const Menu = () => menu.map((item) => <a key={item.href} href={item.href}>{item.label}</a>);

function Story({ ask }) {
  const { story } = useContent();
  return (
    <section className="story dark" data-story>
      <div className="story-pin">
        <canvas aria-hidden="true" />
        {story.map((step, i) => (
          <div key={i} className="wide story-step" data-step data-on={i === 0 ? '' : undefined}>
            <AnimatedText as={i === 0 ? 'h1' : 'h2'} className="display" effect="forge">{step.title}</AnimatedText>
            <AnimatedText as="p" effect="words">{step.text}</AnimatedText>
            {i === 0 && (
              <div className="actions" data-fade>
                <a className="button" href="#termin">Rezerviraj termin</a>
                <a className="link" href="#graviranje">Pogledajte graviranje</a>
              </div>
            )}
            {i === story.length - 1 && (
              <div className="actions" data-fade>
                <a className="button" href="#termin" onClick={() => ask(services.rings, 'Vere')}>Dođite po svoje vere</a>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Pieces() {
  const { pieces, piecesTitle } = useContent();
  return (
    <section className="pieces" id="vere" data-pieces>
      <div className="pieces-pin">
        <div className="display big-word" data-big-word aria-hidden="true">Zauvijek</div>
        <div className="rail" data-rail>
          <div className="rail-head">
            <AnimatedText className="display" effect="roll">{piecesTitle}</AnimatedText>
            {SHOW_GALLERY && <a className="link" href="/gallery">Cijela galerija</a>}
          </div>
          {pieces.map((piece, i) => {
            const { size, shift, tilt } = RHYTHM[i % RHYTHM.length];
            return (
              <figure key={piece.id} style={{ '--size': size, '--shift': shift, '--tilt': `${tilt}deg` }}>
                <img src={piece.src} alt={piece.name} width="1000" height="1000" fetchPriority="low" decoding="async" />
                <figcaption><b>{piece.name}</b><span>{piece.note}</span></figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Watch() {
  const { watch } = useContent();
  return (
    <section className="watch dark" id="satovi" data-watch>
      <div className="watch-pin">
        <div className="watch-picture" role="img" aria-label="Zlatni sat sa zelenim brojčanikom sastavlja se dio po dio"><canvas /></div>
        {watch.titles.map((title, i) => (
          <div key={i} className="wide watch-title" data-step>
            <AnimatedText as={i === 0 ? 'h2' : 'h3'} className="display title" effect="click">{title}</AnimatedText>
            {i === watch.titles.length - 1 && (
              <>
                <AnimatedText as="p" className="body" effect="words">{watch.text}</AnimatedText>
                <div data-fade><OpenNow /></div>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Zlatarna({ content }) {
  const root = useRef(null);
  const [request, setRequest] = useState(null);
  // Links around the page fill in the booking form
  const ask = (service, note) => setRequest({ service, note });

  useEffect(() => mountScene(root.current), []);
  // The gallery links here with the name of a piece
  useEffect(() => {
    const piece = new URLSearchParams(window.location.search).get('komad');
    if (piece) ask(services.rings, piece.slice(0, 100));
  }, []);

  return (
    <ContentContext value={content}>
      <div ref={root} className="zlatarna" id="pocetak">
        <header className="wide dark">
          <a className="name" href="#pocetak">{NAME}</a>
          <nav aria-label="Glavna">
            <Menu />
            <a className="button" href="#termin">Rezerviraj termin</a>
          </nav>
        </header>
        <main>
          <Story ask={ask} />
          <TextEngraving ask={ask} />
          <PhotoEngraving ask={ask} />
          <Pieces />
          <StonePicker ask={ask} />
          <Watch />
          <Booking request={request} />
        </main>
        <footer className="wide dark">
          <a className="name" href="#pocetak">{NAME}</a>
          <p>© {new Date().getFullYear()} {NAME}, Livno</p>
          <nav aria-label="Podnožje"><Menu /></nav>
        </footer>
      </div>
    </ContentContext>
  );
}
