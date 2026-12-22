import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import '@fontsource/caveat/500.css';
import '@fontsource/cinzel/400.css';
import '@fontsource/great-vibes/400.css';
import '@fontsource/playfair-display/400.css';
import AnimatedText from './AnimatedText.jsx';
import { asset, engravingFonts, services } from './content.js';
import { useContent } from './content-context.js';
import { animate, clamp, whenSeen } from './math.js';

const WIDTH = 1800;
const HEIGHT = 900;
const LONGEST = 26; // letters that fit on the ring
const BURN = 1700; // ms

// Three copies of the text make it look cut into the gold: light edge, shadow, groove
const LAYERS = [
  { fill: '#ffe9c4', opacity: 0.75, dx: 1.5, dy: 3 },
  { fill: '#1c0b02', opacity: 0.55, dy: -1.5 },
  { fill: '#4a2408', opacity: 0.92 },
];

/** The biggest letters with which the text still fits on the ring. The font has to be loaded. */
function fitSize(words, family) {
  const c = document.createElement('canvas').getContext('2d');
  c.font = `100px "${family}"`;
  return Math.min(168, 1180 / (c.measureText(words).width / 100 + words.length * 0.012));
}

export default function TextEngraving({ ask }) {
  const { textEngraving: content } = useContent();
  const [font] = engravingFonts;
  // What is typed and what is on the ring are two things: the ring changes only when the laser runs.
  const [draft, setDraft] = useState(content.start);
  const [picked, setPicked] = useState(font.family);
  const [ring, setRing] = useState({ words: content.start, font, size: Math.min(164, 2300 / Math.max(9, content.start.length)) });
  const [error, setError] = useState('');
  const band = useRef(null);
  const input = useRef(null);
  const path = useRef(null);
  const text = useRef(null);
  const visiblePart = useRef(null); // only the part left of the laser is visible
  const laser = useRef(null);
  const cancel = useRef(() => {});
  const isFirst = useRef(true);

  const reveal = (t) => {
    const total = path.current.getTotalLength();
    const length = text.current.getComputedTextLength();
    const point = path.current.getPointAtLength(clamp((total - length) / 2 - 14 + (length + 28) * t, 0, total));
    visiblePart.current.setAttribute('width', t >= 1 ? WIDTH : Math.max(0, point.x));
    laser.current.setAttribute('transform', `translate(${point.x} ${point.y - 48 + 26 * Math.sin(t * ring.words.length * 9)})`);
    laser.current.style.opacity = t > 0.01 && t < 0.995 ? 1 : 0;
  };
  const burn = () => {
    cancel.current();
    cancel.current = animate(BURN, reveal);
  };

  useEffect(() => {
    let mounted = true;
    whenSeen(band.current, 0.5).then(() => {
      if (mounted) burn();
    });
    return () => {
      mounted = false;
      cancel.current();
    };
  }, []);
  // Every press of the button makes a new `ring`, so the same words can be engraved again.
  useLayoutEffect(() => {
    if (!isFirst.current) burn();
    isFirst.current = false;
  }, [ring]);

  const engrave = async (event) => {
    event.preventDefault();
    const words = draft.trim();
    if (!words) {
      setError('Upišite tekst za gravuru.');
      input.current.focus();
      return;
    }
    input.current.blur(); // puts the phone's keyboard away
    const chosen = engravingFonts.find(({ family }) => family === picked);
    await document.fonts.load(`100px "${picked}"`, words).catch((reason) => console.error('Font did not load:', reason));
    setRing({ words, font: chosen, size: fitSize(words, picked) });
    band.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  return (
    <section className="engraving dark" id="graviranje" data-text-engraving>
      <div className="wide engraving-head">
        <AnimatedText className="display title" effect="laser">{content.title}</AnimatedText>
        <AnimatedText as="p" className="body" effect="words">{content.text}</AnimatedText>
      </div>

      <svg ref={band} className="band" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Zlatna vera s gravurom: ${ring.words}`}>
        <defs>
          <path ref={path} id="engraving-path" d="M200 555 Q900 822 1600 555" />
          <clipPath id="engraving-window">
            <rect ref={visiblePart} width="0" height={HEIGHT} />
          </clipPath>
          <radialGradient id="engraving-laser">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".18" stopColor="#ffd9a0" stopOpacity=".95" />
            <stop offset="1" stopColor="#ff8a2a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <image href={asset('band.webp')} width={WIDTH} height={HEIGHT} />
        <g clipPath="url(#engraving-window)" textAnchor="middle" fontSize={ring.size} style={{ fontFamily: `"${ring.font.family}"` }}>
          {LAYERS.map((layer, i) => (
            <text key={i} ref={i === 2 ? text : null} {...layer}>
              <textPath href="#engraving-path" startOffset="50%">{ring.words}</textPath>
            </text>
          ))}
        </g>
        <g ref={laser} style={{ opacity: 0 }}>
          <circle r="90" fill="url(#engraving-laser)" />
          <circle r="5" fill="#fff" />
        </g>
      </svg>

      <form className="wide engraving-form" onSubmit={engrave} noValidate>
        <div className="engraving-words">
          <label>
            Vaša poruka
            <input
              ref={input}
              className="field"
              type="text"
              name="words"
              value={draft}
              maxLength={LONGEST}
              autoComplete="off"
              enterKeyHint="done"
              aria-invalid={error ? true : undefined}
              aria-describedby="words-error"
              onChange={(e) => {
                setDraft(e.target.value);
                setError('');
              }}
            />
          </label>
          <p className="error" id="words-error" role="alert">{error}</p>
        </div>
        <label className="engraving-font">
          Slova
          <select className="field" name="font" value={picked} onChange={(e) => setPicked(e.target.value)}>
            {engravingFonts.map(({ label, family }) => <option key={family} value={family} style={{ fontFamily: `"${family}"` }}>{label}</option>)}
          </select>
        </label>
        <button className="button" type="submit">Graviraj</button>
        <a className="link" href="#termin" onClick={() => ask(services.engraving, `Gravura: „${ring.words}“, slova: ${ring.font.label}`)}>Želim ovu gravuru</a>
      </form>
    </section>
  );
}
