import { clamp, smooth } from './math.js';
import { effects } from './text-effects.js';

// Sentences and blocks that arrive and leave by the clock. Once started, each one plays to its end.

// Seconds
const ARRIVE = { forge: 1.2, laser: 1.1, swing: 0.75, roll: 0.9, words: 0.8, block: 0.7 };
const LEAVE = { forge: 0.4, laser: 0.4, swing: 0.22, roll: 0.4, words: 0.4, block: 0.4 };
const WAIT = { words: 0.3, block: 0.45 };

// apply(come, go) gets two numbers from 0 to 1: how far it has arrived and left.
function createItem(el, kind, apply) {
  let come = 0;
  let go = 0;
  let wait = WAIT[kind] ?? 0;
  let shown = '';
  const isHidden = () => come <= 0 || go >= 1;

  const enter = (dt) => {
    if (go > 0) go = clamp(go - dt / LEAVE[kind]);
    else if (wait > 0) wait -= dt;
    else come = clamp(come + dt / ARRIVE[kind]);
  };
  const leave = (place, dt) => {
    if (isHidden()) {
      come = go = place > 0 ? 1 : 0;
      wait = WAIT[kind] ?? 0;
    } else if (place > 0 || go > 0) {
      come = clamp(come + dt / ARRIVE[kind]);
      go = clamp(go + dt / LEAVE[kind]);
    } else {
      come = clamp(come - dt / LEAVE[kind]);
    }
  };

  return {
    el,
    isHidden,
    // place: -1 = its turn has not come yet, 0 = now, 1 = it is over
    step(place, dt) {
      if (place === 0) enter(dt);
      else leave(place, dt);
      const next = `${come} ${go}`;
      if (next !== shown) apply(come, go);
      shown = next;
    },
  };
}

function createText(el) {
  const kind = el.dataset.effect;
  // Same "random" numbers on every visit
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const parts = [...el.querySelectorAll(kind === 'words' ? '.word' : '.letter')];
  const drift = parts.map(() => random() * 2 - 1);
  const lift = parts.map(random);
  const delay = parts.map(random);
  const last = Math.max(1, parts.length - 1);
  return createItem(el, kind, (come, go) => {
    parts.forEach((part, i) => {
      const atRest = effects[kind](part.style, { come, go, at: i / last, i, drift: drift[i], lift: lift[i], delay: delay[i] });
      if (atRest) part.removeAttribute('style');
    });
  });
}

const createBlock = (el) =>
  createItem(el, 'block', (come, go) => {
    const here = smooth(0, 1, come);
    el.style.opacity = here * (1 - go);
    el.style.transform = here === 1 && go === 0 ? '' : `translate3d(0, ${(1 - here) * 40 - go * 30}px, 0)`;
  });

/** Everything inside `root` that is marked with data-effect (text) or data-fade (block). */
export const findItems = (root) => [
  ...[...root.querySelectorAll('[data-effect]')].map(createText),
  ...[...root.querySelectorAll('[data-fade]')].map(createBlock),
];
