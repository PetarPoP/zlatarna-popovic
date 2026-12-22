import { useState } from 'react';
import AnimatedText from './AnimatedText.jsx';
import { asset, golds, services } from './content.js';
import { useContent } from './content-context.js';

// Sparkles over the stone: left %, top %, size px, length s, delay s, colour
const SPARKLES = [
  [30, 16, 64, 3.1, 0, '#fff'],
  [38, 21, 46, 3.7, 0.9, '#8fd8ff'],
  [26, 24, 52, 2.9, 1.6, '#ffc36b'],
  [35, 12, 38, 3.4, 2.2, '#ff9bc2'],
  [41, 15, 42, 4.1, 0.4, '#b9ffd2'],
  [32, 26, 34, 3.3, 2.7, '#fff'],
];

const Choice = ({ legend, options, value, onChange }) => (
  <fieldset>
    <legend>{legend}</legend>
    <div className="pills">
      {options.map((option) => (
        <button key={option.id} type="button" aria-pressed={option.id === value.id} onClick={() => onChange(option)}>
          {option.color && <i style={{ background: option.color }} />}
          {option.label}
        </button>
      ))}
    </div>
  </fieldset>
);

export default function StonePicker({ ask }) {
  const { stones, stonesTitle } = useContent();
  const [stone, setStone] = useState(stones[0]);
  const [gold, setGold] = useState(golds[0]);
  const name = `${gold.name}, ${stone.name}`;

  return (
    <section className="stones" id="kamen">
      <div className="wide stones-grid">
        <div className="stone-picture" data-parallax="-0.07">
          {golds.flatMap((g) => stones.map((s) => (
            <img key={g.id + s.id} src={asset(`k_${g.id}_${s.id}.webp`)} alt={g === gold && s === stone ? `Zaručnički prsten: ${name}` : ''} data-shown={g === gold && s === stone} width="1000" height="1000" loading="lazy" decoding="async" />
          )))}
          <div className="sparkles" data-stone={stone.id} aria-hidden="true">
            {SPARKLES.map(([left, top, size, length, delay, color]) => (
              <i key={left} style={{ left: `${left}%`, top: `${top}%`, '--size': `${size}px`, '--color': color, animationDuration: `${length}s`, animationDelay: `${delay}s` }} />
            ))}
          </div>
        </div>

        <div>
          <AnimatedText className="display title" effect="roll">{stonesTitle}</AnimatedText>
          <div className="stone-choice" data-fade>
            <Choice legend="Kamen" options={stones} value={stone} onChange={setStone} />
            <Choice legend="Zlato" options={golds} value={gold} onChange={setGold} />
            <div aria-live="polite">
              <p className="stone-name">{name}</p>
              <p className="body stone-text">{stone.text}</p>
            </div>
            <a className="button green" href="#termin" onClick={() => ask(services.rings, `Zaručnički prsten: ${name.toLowerCase()}`)}>Usporedite ih uživo</a>
          </div>
        </div>
      </div>
    </section>
  );
}
