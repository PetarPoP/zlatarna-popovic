import { clamp, smooth } from './math.js';

// Each effect gets a letter's style and:
//   come, go   0 to 1, how far the whole text has arrived or left
//   at         0 to 1, place of the letter in the text
//   i, drift, lift, delay   order and random numbers of the letter
// It returns true when the letter is at rest, and its style is then cleared.

const rounded = (x, steps = 5) => Math.round(x * steps) / steps;

export const effects = {
  // Arrives glowing, cools down, leaves like sparks
  forge(style, { come, go, at, drift, lift, delay }) {
    const progress = come * 1.9 - 0.9 * at;
    const here = smooth(0, 1, progress);
    const gone = smooth(0, 1, go * 1.75 - 0.75 * delay);
    if (here >= 1 && gone <= 0) return true;
    const heat = Math.max(1 - smooth(0.25, 1, progress), gone);
    style.opacity = here * (1 - gone);
    style.transform = `translate(${drift * gone * 0.7}em, ${(1 - here) * 0.5 - gone * (0.35 + lift * 1.1)}em) rotate(${drift * gone * 34}deg) scale(${1 + (1 - here) * 0.22 - gone * 0.45})`;
    style.color = `rgb(${246 + 9 * heat}, ${239 - 95 * heat}, ${228 - 190 * heat})`;
    style.textShadow = heat > 0.02 ? `0 0 ${26 * heat}px rgba(255, 120, 30, ${0.95 * heat})` : '';
    return false;
  },

  // Burned in one letter after another
  laser(style, { come, at }) {
    const here = clamp((come * 1.12 - at) / 0.12);
    if (here >= 1) return true;
    const heat = 1 - here;
    style.opacity = here > 0 ? 1 : 0;
    style.color = `rgb(255, ${239 - 40 * heat}, ${228 - 120 * heat})`;
    style.textShadow = here > 0 ? `0 0 ${30 * heat}px rgba(255, 170, 70, ${heat}), 0 0 6px rgba(255, 240, 210, ${heat})` : '';
    return false;
  },

  // Falls into place in small steps, like a gear
  click(style, { come, go, at }) {
    const here = rounded(clamp(come * 1.8 - 0.8 * at));
    const gone = rounded(clamp(go * 1.8 - 0.8 * at));
    if (here >= 1 && gone <= 0) return true;
    style.opacity = here > 0 && gone < 1 ? 1 : 0;
    style.transform = `perspective(5em) rotateX(${(1 - here) * -88 + gone * 88}deg)`;
    return false;
  },

  // Slides in from above and below in turn
  roll(style, { come, at, i }) {
    const here = smooth(0, 1, come * 1.7 - 0.7 * at);
    if (here >= 1) return true;
    style.transform = `translateY(${(1 - here) * (i % 2 ? -118 : 118)}%)`;
    return false;
  },

  // Quiet, word by word, for longer text
  words(style, { come, go, at }) {
    const here = smooth(0, 1, come * 2 - at);
    const gone = smooth(0, 1, go * 2 - at);
    if (here >= 1 && gone <= 0) return true;
    style.opacity = here * (1 - gone);
    style.transform = `translateY(${(1 - here) * 0.6 - gone * 0.5}em)`;
    return false;
  },
};
