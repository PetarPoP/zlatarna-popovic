import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import AnimatedText from './AnimatedText.jsx';
import { asset, services } from './content.js';
import { useContent } from './content-context.js';
import { animate, clamp } from './math.js';

const WIDTH = 1800;
const HEIGHT = 900;
const LONGEST = 26; // letters that fit on the ring

// Three copies of the text make it look cut into the gold: light edge, shadow, groove
const LAYERS = [
  { fill: '#ffe9c4', opacity: 0.75, dx: 1.5, dy: 3 },
  { fill: '#1c0b02', opacity: 0.55, dy: -1.5 },
  { fill: '#4a2408', opacity: 0.92 },
];

export default function TextEngraving({ reveals, ask }) {
  const { textEngraving: content } = useContent();
  const [message, setMessage] = useState(content.start);
  const path = useRef(null);
  const text = useRef(null);
  const visiblePart = useRef(null); // only the part left of the laser is visible
  const laser = useRef(null);
  const touched = useRef(false); // from then on the visitor is in charge, not the scroll
  const cancel = useRef(() => {});
  const shown = message.trim() || ' ';

  const reveal = (t) => {
    const total = path.current.getTotalLength();
    const length = text.current.getComputedTextLength();
    const point = path.current.getPointAtLength(clamp((total - length) / 2 - 14 + (length + 28) * t, 0, total));
    visiblePart.current.setAttribute('width', t >= 1 ? WIDTH : Math.max(0, point.x));
    laser.current.setAttribute('transform', `translate(${point.x} ${point.y - 48 + 26 * Math.sin(t * shown.length * 9)})`);
    laser.current.style.opacity = t > 0.01 && t < 0.995 ? 1 : 0;
  };

  useEffect(() => {
    reveals.current.text = (t) => {
      if (!touched.current) reveal(t);
    };
  });
  useEffect(() => () => cancel.current(), []);

  const burn = useRef(false);
  useLayoutEffect(() => {
    if (!touched.current) return;
    cancel.current();
    if (burn.current) cancel.current = animate(700, reveal);
    else reveal(1);
    burn.current = false;
  }, [message]);

  const change = (value, withLaser) => {
    touched.current = true;
    burn.current = withLaser;
    setMessage(value);
  };

  return (
    <section className="engraving dark" id="graviranje" data-text-engraving>
      <div className="wide engraving-head">
        <AnimatedText className="display title" effect="laser">{content.title}</AnimatedText>
        <AnimatedText as="p" className="body" effect="words">{content.text}</AnimatedText>
      </div>

      <svg className="band" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Zlatna vera s gravurom: ${shown}`}>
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
        <g clipPath="url(#engraving-window)" textAnchor="middle" fontSize={Math.min(168, 2300 / Math.max(9, shown.length))}>
          {LAYERS.map((layer, i) => (
            <text key={i} ref={i === 2 ? text : null} {...layer}>
              <textPath href="#engraving-path" startOffset="50%">{shown}</textPath>
            </text>
          ))}
        </g>
        <g ref={laser} style={{ opacity: 0 }}>
          <circle r="90" fill="url(#engraving-laser)" />
          <circle r="5" fill="#fff" />
        </g>
      </svg>

      <div className="wide engraving-form">
        <label>
          Vaša poruka
          <input className="field" type="text" value={message} maxLength={LONGEST} autoComplete="off" onChange={(e) => change(e.target.value, false)} />
        </label>
        <div className="chips">
          {content.ideas.map((idea) => (
            <button key={idea} type="button" onClick={() => change(idea, true)}>{idea}</button>
          ))}
        </div>
        <a className="button" href="#termin" onClick={() => ask(services.engraving, `Gravura: „${message.trim()}“`)}>Želim ovu gravuru</a>
      </div>
    </section>
  );
}
