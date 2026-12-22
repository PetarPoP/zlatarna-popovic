import { asset } from './content.js';
import { Frames } from './frames.js';
import { clamp, curve, smooth } from './math.js';
import { effects } from './text-effects.js';

// Knobs that are safe to play with.
export const SETTINGS = {
  glide: 6.5, // smooth scroll: lower = longer slide
  phoneBelow: 720, // px, the same number is in zlatarna.css
  sparks: 34, // most sparks at once
};

const RING_FRAMES = 100;
const WATCH_FRAMES = 66;
// Part of the ring film that plays during each story step
const STEP_FILM = [[0, 0.012], [0.155, 0.2], [0.35, 0.46], [0.56, 0.68], [0.86, 1]];
// When each watch title comes in, as a part of the watch section
const WATCH_TITLES = [-0.16, 0.36, 0.71];

const follow = (speed, dt) => 1 - Math.exp(-dt * speed);
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// Wheel scrolling that slides to a stop. Keyboard, touch and scrollbar stay native.
function createGlide(root) {
  const page = document.scrollingElement || document.documentElement;
  let active = false;
  let position = 0;
  let target = 0;
  let lastSet = null;
  const stop = () => {
    active = false;
    lastSet = null;
  };
  const onWheel = (event) => {
    if (event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const max = page.scrollHeight - page.clientHeight;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page.clientHeight : 1;
    if (!active) position = target = page.scrollTop;
    const next = clamp(target + event.deltaY * unit, 0, max);
    if (next === target && !active) return;
    event.preventDefault();
    target = next;
    active = true;
  };
  root.addEventListener('wheel', onWheel, { passive: false });
  return {
    step(dt) {
      if (!active) return;
      // Something else moved the page (a link, a key): let it win.
      if (lastSet !== null && Math.abs(page.scrollTop - lastSet) > 3) return stop();
      position += (target - position) * follow(SETTINGS.glide, dt);
      const done = Math.abs(target - position) < 0.4;
      if (done) position = target;
      page.scrollTo({ top: position, behavior: 'instant' });
      lastSet = page.scrollTop;
      if (done) stop();
    },
    destroy: () => root.removeEventListener('wheel', onWheel),
  };
}

// The gold: background glow, the current picture and sparks
function createGold(canvas, frames) {
  const c = canvas.getContext('2d');
  const blur = Object.assign(document.createElement('canvas'), { width: 28, height: 28 });
  const blurred = blur.getContext('2d');
  blurred.imageSmoothingQuality = 'high';
  let sparks = [];

  const drawSparks = (heat, x, y, size, stretch, time, dt) => {
    if (heat > 0.25 && sparks.length < SETTINGS.sparks && Math.random() < 0.3 * heat) {
      sparks.push({
        x: x + (Math.random() - 0.5) * size * (0.18 + 0.6 * stretch),
        y: y + (Math.random() - 0.5) * size * 0.1,
        vx: (Math.random() - 0.5) * 34,
        vy: -30 - Math.random() * 95,
        life: 1,
        r: 0.7 + Math.random() * 1.3,
      });
    }
    sparks = sparks.filter((s) => {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx += Math.sin(time * 3 + s.r * 9) * 40 * dt;
      s.life -= dt * 0.55;
      if (s.life <= 0) return false;
      c.fillStyle = `rgba(255, ${110 + 120 * s.life}, ${40 + 90 * s.life}, ${s.life})`;
      c.beginPath();
      c.arc(s.x, s.y, s.r, 0, 7);
      c.fill();
      return true;
    });
  };

  return ({ film, direction, width, unit, dpr, phone, time, dt }) => {
    // The camera comes closer while the gold is being stretched
    const near = smooth(0.02, 0.16, film) * (1 - smooth(0.24, 0.42, film));
    const x = phone ? width * 0.5 : width * (0.705 - 0.035 * near);
    const y = phone ? unit * (0.35 + 0.02 * near) : unit * (0.52 - 0.02 * near);
    const size = phone ? Math.min(width * 1.12, unit * 0.62) * (1 + 0.1 * near) : Math.min(unit * 0.99, width * 0.6) * (1 + 0.12 * near);
    const heat = 1 - smooth(0.22, 0.5, film);
    const cool = smooth(0.44, 0.68, film);
    const flicker = 1 + 0.05 * Math.sin(time * 7) * Math.sin(time * 3.1);

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingQuality = 'high';
    c.fillStyle = `rgb(${mix([14, 8, 6], [10, 37, 30], cool)})`;
    c.fillRect(0, 0, width, unit);
    const glow = c.createRadialGradient(x, y, 0, x, y, size * (0.72 + 0.2 * heat) * flicker);
    const color = mix([44, 104, 84], [214, 74, 16], heat);
    for (let i = 0; i <= 8; i++) glow.addColorStop(i / 8, `rgba(${color}, ${(0.3 + 0.16 * heat) * (1 - i / 8) ** 2.2})`);
    c.fillStyle = glow;
    c.fillRect(0, 0, width, unit);

    const picture = frames.get(Math.round(film * (RING_FRAMES - 1)), direction, phone ? 24 : 36);
    if (picture) {
      if (heat > 0.02) {
        blurred.clearRect(0, 0, 28, 28);
        blurred.drawImage(picture, 4, 4, 20, 20);
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.42 * heat * flicker;
        c.drawImage(blur, x - size * 0.7, y - size * 0.7, size * 1.4, size * 1.4);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
      }
      c.drawImage(picture, x - size / 2, y - size / 2, size, size);
    }
    drawSparks(heat, x, y, size, smooth(0.02, 0.16, film), time, dt);
  };
}

function createWatch(canvas, frames) {
  const c = canvas.getContext('2d');
  return (film, direction, phone) => {
    const picture = frames.get(Math.round(film * (WATCH_FRAMES - 1)), direction, 34);
    if (!picture) return;
    const { width, height } = canvas;
    const size = phone ? Math.min(width * 1.12, height * 1.05) : Math.min(width * 1.06, height * 1.12);
    c.clearRect(0, 0, width, height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(picture, (width - size) / 2, (height - size) / 2, size, size);
  };
}

// Same "random" numbers on every visit
function readText(el) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const parts = [...el.querySelectorAll(el.dataset.effect === 'words' ? '.word' : '.letter')];
  const drift = parts.map(() => random() * 2 - 1);
  const lift = parts.map(random);
  const delay = parts.map(random);
  return { el, effect: effects[el.dataset.effect], quiet: el.dataset.effect === 'words', parts, drift, lift, delay, shown: '' };
}

// Starts the page inside `root` and returns a function that stops it.
// `reveals` holds { text, photo }: functions that burn the engravings, 0 to 1.
export function mountScene(root, reveals) {
  const $ = (selector) => root.querySelector(selector);
  const $$ = (selector) => [...root.querySelectorAll(selector)];
  const story = $('[data-story]');
  const goldCanvas = story.querySelector('canvas');
  const watchSection = $('[data-watch]');
  const watchCanvas = watchSection.querySelector('canvas');
  const rail = $('[data-rail]');
  const bigWord = $('[data-big-word]');
  const steps = $$('[data-step]');
  const watchTitles = $$('[data-watch-title]');
  const texts = $$('[data-effect]').map(readText);
  const fades = $$('[data-fade]');
  const parallax = $$('[data-parallax]');

  let phone = false;
  let width = 0;
  let unit = 0; // one screen in px
  let height = 0; // whole page
  let dpr = 1;
  let box = {}; // where the sections are
  let railWidth = 0;
  let toFilm = () => 0;
  let dirty = true;
  let visible = true;
  let scroll = null;

  const redraw = () => {
    dirty = true;
  };
  const frameSize = window.innerWidth < SETTINGS.phoneBelow ? 640 : 900;
  const ringFrames = new Frames(RING_FRAMES, frameSize, redraw);
  const watchFrames = new Frames(WATCH_FRAMES, frameSize, redraw);
  ringFrames.load(asset('vera.json'), asset('vera-start.webp'));
  const drawGold = createGold(goldCanvas, ringFrames);
  const drawWatch = createWatch(watchCanvas, watchFrames);

  const measure = () => {
    const w = root.clientWidth || 1;
    phone = w < SETTINGS.phoneBelow;
    // On phones the address bar changes the height all the time: ignore small changes.
    if (!(phone && width === w && unit && Math.abs(unit - window.innerHeight) < 160)) unit = window.innerHeight;
    width = w;
    root.style.setProperty('--u', `${unit}px`);

    // Clear what we moved, then measure
    texts.forEach((text) => {
      text.shown = '';
      text.parts.forEach((part) => part.removeAttribute('style'));
    });
    watchTitles.forEach((el) => el.style.removeProperty('visibility'));
    fades.forEach((el) => ['opacity', 'transform', 'pointer-events'].forEach((p) => el.style.removeProperty(p)));
    [rail, bigWord, ...parallax].forEach((el) => el.style.removeProperty('transform'));

    const top = root.getBoundingClientRect().top;
    const place = (el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top - top, height: r.height };
    };
    height = root.offsetHeight;
    box = {
      story: place(story),
      steps: steps.map(place),
      text: place($('[data-text-engraving]')),
      photo: place($('[data-photo-engraving]')),
      pieces: place($('[data-pieces]')),
      watch: place(watchSection),
      fades: fades.map(place),
      parallax: parallax.map(place),
    };
    texts.forEach((text) => {
      text.top = place(text.el).top;
      text.step = steps.findIndex((el) => el.contains(text.el));
      text.watch = watchTitles.findIndex((el) => el.contains(text.el));
    });
    railWidth = Math.max(0, rail.scrollWidth - w);

    const xs = [];
    const ys = [];
    box.steps.forEach((step, i) => {
      const room = step.height - unit;
      xs.push(step.top + room * (i ? 0.12 : 0.05), step.top + Math.max(room * (i === steps.length - 1 ? 0.9 : 0.72), room * 0.12 + 1));
      ys.push(...STEP_FILM[i]);
    });
    toFilm = curve(xs, ys);

    dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1) * (phone ? 0.75 : 1));
    goldCanvas.width = Math.round(w * dpr);
    goldCanvas.height = Math.round(unit * dpr);
    const watchBox = watchCanvas.getBoundingClientRect();
    watchCanvas.width = Math.round(watchBox.width * dpr);
    watchCanvas.height = Math.round(watchBox.height * dpr);
    dirty = true;
  };

  // How far a text has arrived and left
  const timing = (text, now) => {
    if (text.step >= 0) {
      const step = box.steps[text.step];
      const at = (scroll - step.top) / unit;
      const come = text.step === 0 ? clamp((now - start - (text.quiet ? 900 : 250)) / 1500) : clamp((at + 0.5) / 0.52);
      const go = text.step === steps.length - 1 ? 0 : clamp((at - Math.max(0, step.height / unit - 1)) / 0.44);
      return [come, go];
    }
    if (text.watch >= 0) {
      const at = (scroll - box.watch.top) / Math.max(1, box.watch.height - unit) - WATCH_TITLES[text.watch];
      return [clamp(at / 0.13), text.watch === watchTitles.length - 1 ? 0 : clamp((at - 0.37) / 0.13)];
    }
    const end = Math.min(text.top - unit * 0.62, height - unit);
    return [clamp((scroll - end) / (unit * 0.32) + 1), 0];
  };

  const moveTexts = (now) => {
    texts.forEach((text) => {
      const [come, go] = timing(text, now);
      const key = `${come.toFixed(3)} ${go.toFixed(3)}`;
      if (key === text.shown) return;
      text.shown = key;
      if (text.watch >= 0) watchTitles[text.watch].style.visibility = come <= 0 || go >= 1 ? 'hidden' : '';
      const last = Math.max(1, text.parts.length - 1);
      text.parts.forEach((part, i) => {
        const atRest = text.effect(part.style, { come, go, at: i / last, i, drift: text.drift[i], lift: text.lift[i], delay: text.delay[i] });
        if (atRest) part.removeAttribute('style');
      });
    });
  };

  const moveBlocks = () => {
    fades.forEach((el, i) => {
      const step = steps.findIndex((s) => s.contains(el));
      let come = 1;
      let go = 0;
      if (step >= 0) {
        const at = (scroll - box.steps[step].top) / unit;
        const length = Math.max(0, box.steps[step].height / unit - 1);
        if (step > 0) come = smooth(-0.42, -0.02, at);
        if (step < steps.length - 1) go = smooth(length + 0.05, length + 0.46, at);
      } else {
        const end = Math.min(box.fades[i].top - unit * 0.74, height - unit);
        come = smooth(end - unit * 0.24, end, scroll);
      }
      const opacity = come * (1 - go);
      el.style.opacity = opacity;
      el.style.transform = `translate3d(0, ${(1 - come) * 50 - go * 40}px, 0)`;
      el.style.pointerEvents = opacity < 0.35 ? 'none' : '';
    });
    parallax.forEach((el, i) => {
      el.style.transform = `translate3d(0, ${(box.parallax[i].top - scroll - unit * 0.5) * Number(el.dataset.parallax)}px, 0)`;
    });
  };

  const moveRail = () => {
    if (phone) return;
    const t = clamp((scroll - box.pieces.top) / Math.max(1, box.pieces.height - unit));
    rail.style.transform = `translate3d(${-t * railWidth}px, 0, 0)`;
    bigWord.style.transform = `translate3d(${-t * railWidth * 0.28}px, 0, 0)`;
  };

  const glide = createGlide(root);
  const start = performance.now();
  let last = start;
  let raf = 0;

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (!visible) return;
    glide.step(dt);

    const next = clamp(-root.getBoundingClientRect().top, 0, Math.max(1, height - unit));
    const moved = scroll === null || Math.abs(next - scroll) > 0.05;
    const changed = moved || dirty;
    const direction = scroll !== null && next < scroll ? -1 : 1;
    scroll = next;
    dirty = false;
    const near = ({ top, height: h }, margin = 1) => scroll > top - unit * margin && scroll < top + h;

    if (near(box.story)) {
      const film = toFilm(scroll);
      // Hot gold flickers even when the page stands still
      if (changed || film < 0.5) drawGold({ film, direction, width, unit, dpr, phone, time: now / 1000, dt });
    } else {
      ringFrames.clear();
    }
    if (near(box.watch, 4)) watchFrames.load(asset('sat.json'));
    if (near(box.watch)) {
      const film = clamp((scroll - box.watch.top + unit * 0.25) / Math.max(1, box.watch.height - unit * 0.88));
      if (changed) drawWatch(film, direction, phone);
    } else {
      watchFrames.clear();
    }
    if (changed && near(box.text)) reveals.text?.(smooth(-0.35, 0.35, (scroll - box.text.top) / unit));
    if (changed && near(box.photo)) reveals.photo?.(clamp((scroll - box.photo.top + unit * 0.45) / (unit * 0.75)));

    if (changed) moveRail();
    moveTexts(now);
    if (changed) moveBlocks();
  };

  window.addEventListener('resize', measure);
  // Late fonts and new content change the page height.
  const resize = new ResizeObserver(() => {
    if (Math.abs(root.offsetHeight - height) > 1) measure();
  });
  resize.observe(root);
  const seen = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
  });
  seen.observe(root);
  measure();
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    glide.destroy();
    window.removeEventListener('resize', measure);
    resize.disconnect();
    seen.disconnect();
    ringFrames.clear();
    watchFrames.clear();
  };
}
