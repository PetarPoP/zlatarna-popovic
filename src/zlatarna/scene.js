import Lenis from 'lenis';
import { findItems } from './arrivals.js';
import { asset } from './content.js';
import { Frames } from './frames.js';
import { clamp, spring } from './math.js';
import { RING_FRAMES, WATCH_FRAMES, createGold, createGoldSource, createWatch, createWatchSource } from './pictures.js';

// The scroll only picks a scene. Everything in the scene then plays to its end by the clock,
// so the page can't be stopped with half a sentence or half a ring on the screen.

const PHONE_BELOW = 720; // px, the same number is in zlatarna.css
const GLIDE = 0.09; // smooth scroll: lower = longer slide
const SHARPEST = 1.5; // canvas pixels per screen pixel: higher is sharper and slower
const SETTLE_AFTER = 0.16; // seconds without scrolling before the page slides to a whole screen

// scenes: where in the film (0 to 1) each scene ends and rests. Only whole things: no open ring, no half a watch.
// pace: higher = the film plays slower
const RINGS = { scenes: [0, 0.2, 0.5, 0.69, 1], pace: 0.6 };
const WATCH = { scenes: [0.18, 0.76, 1], pace: 0.8 };

const placeInRow = (el) => ({ left: el.offsetLeft, right: el.offsetLeft + el.offsetWidth });

/** How far the ring row slides for each of its stops, so that a stop shows whole pieces. */
function findStops(rail, width) {
  const figures = [...rail.querySelectorAll('figure')].map(placeInRow);
  const end = Math.max(0, rail.scrollWidth - width);
  const stops = [0];
  let next = figures.findIndex((f) => f.right > width);
  while (next >= 0 && next < figures.length) {
    let last = next;
    while (figures[last + 1]?.right - figures[next].left <= width) last++;
    stops.push(clamp((figures[next].left + figures[last].right - width) / 2, 0, end));
    next = last + 1;
  }
  return stops;
}

// Starts the page inside `root` and returns a function that stops it.
export function mountScene(root) {
  const $ = (selector) => root.querySelector(selector);
  const $$ = (selector) => [...root.querySelectorAll(selector)];
  const goldCanvas = $('[data-story] canvas');
  const watchCanvas = $('[data-watch] canvas');
  const piecesSection = $('[data-pieces]');
  const engraving = $('[data-text-engraving]');
  const rail = $('[data-rail]');
  const bigWord = $('[data-big-word]');
  const parallax = $$('[data-parallax]').map((el) => ({ el, top: 0 }));

  let phone = false;
  let width = 0;
  let unit = 0; // one screen in px
  let height = 0; // whole page
  let dpr = 1;
  let stops = [0];
  let pieces = { top: 0, height: 0 };
  let halfway = []; // [from, to]: places between two whole screens, where the page doesn't stay
  let dirty = true;
  let visible = true;
  let scroll = null;

  // isAlive(value): does something move even when the film stands still?
  const createFilm = (section, { scenes, pace }, source, draw, isAlive) => ({
    section,
    scenes,
    pace,
    source,
    draw,
    isAlive,
    at: spring(),
    steps: [...section.querySelectorAll('[data-step]')].map((el) => ({ el, items: findItems(el) })),
    top: 0,
    height: 0,
  });
  const createFrames = (count) =>
    new Frames(count, window.innerWidth < PHONE_BELOW ? 640 : 900, () => {
      dirty = true;
    });
  const ringFrames = createFrames(RING_FRAMES);
  ringFrames.loadPoster(asset('vera-start.webp'));
  const gold = createGoldSource(ringFrames);
  gold.load();
  const clockwork = createWatchSource(createFrames(WATCH_FRAMES));
  const story = createFilm($('[data-story]'), RINGS, gold, createGold(goldCanvas, gold), (value) => value < 0.5); // hot gold flickers
  const watch = createFilm($('[data-watch]'), WATCH, clockwork, createWatch(watchCanvas, clockwork), () => clockwork.live !== null); // gears turn

  // Everything outside the two films arrives once, when it comes into view
  const loose = findItems(root)
    .filter(({ el }) => !el.closest('[data-step]'))
    .map((item) => ({ item, top: 0, place: -1 }));

  const measure = () => {
    const w = root.clientWidth || 1;
    phone = w < PHONE_BELOW;
    // On phones the address bar changes the height all the time: ignore small changes.
    if (!(phone && width === w && unit && Math.abs(unit - window.innerHeight) < 160)) unit = window.innerHeight;
    width = w;
    root.style.setProperty('--u', `${unit}px`);
    stops = phone ? [0] : findStops(rail, w);
    root.style.setProperty('--stops', stops.length);
    [rail, bigWord, ...parallax.map(({ el }) => el)].forEach((el) => el.style.removeProperty('transform'));

    const top = root.getBoundingClientRect().top;
    const place = (el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top - top, height: r.height };
    };
    height = root.offsetHeight;
    [story, watch].forEach((film) => Object.assign(film, place(film.section)));
    pieces = place(piecesSection);
    loose.forEach((entry) => Object.assign(entry, { top: place(entry.item.el).top }));
    parallax.forEach((entry) => Object.assign(entry, { top: place(entry.el).top }));

    const near = unit * 0.3;
    const pinned = phone ? [watch] : [pieces, watch];
    halfway = [
      [story.top + story.height - unit, place(engraving).top],
      ...pinned.flatMap((s) => [[s.top - near, s.top], [s.top + s.height - unit, s.top + s.height - unit + near]]),
    ];

    dpr = Math.max(1, Math.min(SHARPEST, window.devicePixelRatio || 1));
    [goldCanvas, watchCanvas].forEach((canvas) => {
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    });
    dirty = true;
  };

  const isNear = (section, margin = 1) => scroll > section.top - unit * margin && scroll < section.top + section.height;
  /** 0 to 1 through a section that holds the screen. */
  const through = (section) => clamp((scroll - section.top) / Math.max(1, section.height - unit));

  const playSteps = (film, now, inView, dt) => {
    // One sentence at a time: the next one waits until the last one is gone.
    const isFree = film.steps.every((step, i) => i === now || step.items.every((item) => item.isHidden()));
    film.steps.forEach(({ el, items }, i) => {
      items.forEach((item) => {
        const place = inView ? Math.sign(now - i) : -1;
        if (place !== 0 || isFree || !item.isHidden()) item.step(place, dt);
      });
      el.toggleAttribute('data-on', i === now ? inView : items.some((item) => !item.isHidden()));
    });
  };

  /** Moves a film and its sentences toward the scene that the scroll has picked. */
  const playFilm = (film, time, dt) => {
    const now = Math.min(film.scenes.length - 1, Math.floor(through(film) * film.scenes.length));
    const target = film.scenes[now];
    const inView = isNear(film, 0.6);
    const before = film.at.value;
    if (inView) film.at.step(target, dt, film.pace);
    else film.at.jump(scroll < film.top ? 0 : target); // from above, the first scene plays on arrival
    playSteps(film, now, inView, dt);

    if (!isNear(film)) return film.source.clear();
    const { value, direction } = film.at;
    if (value !== before || dirty || film.isAlive(value)) film.draw({ film: value, direction, width, unit, dpr, phone, time, dt });
  };

  const playLoose = (dt) => {
    loose.forEach((entry) => {
      const below = (entry.top - scroll) / unit;
      if (below < 0.92) entry.place = 0;
      else if (below > 1.1) entry.place = -1;
      entry.item.step(entry.place, dt);
    });
  };

  const railAt = spring();
  let railStop = 0;
  const moveRail = (dt) => {
    if (phone) return;
    const target = stops[Math.min(stops.length - 1, Math.floor(through(pieces) * stops.length))];
    const before = railAt.value;
    if (isNear(pieces)) railAt.step(target, dt, 0.42);
    else railAt.jump(target);
    if (target !== railStop || dirty) {
      // Pieces that the edge of the screen would cut fade out
      railStop = target;
      [...rail.children].forEach((el) => {
        const { left, right } = placeInRow(el);
        el.toggleAttribute('data-cut', left < target - 1 || right > target + width + 1);
      });
    }
    if (railAt.value === before && !dirty) return;
    rail.style.transform = `translate3d(${-railAt.value}px, 0, 0)`;
    bigWord.style.transform = `translate3d(${-railAt.value * 0.28}px, 0, 0)`;
  };

  const lenis = new Lenis({ autoRaf: false, anchors: { duration: 1.4 }, lerp: GLIDE, respectReducedMotion: false });
  // lenis/snap has one distance for all its points. Here each gap has its own, and touch has to work too.
  let still = 0;
  let touching = false;
  const onTouch = (event) => {
    touching = event.touches.length > 0;
    still = 0;
  };
  const settle = (moved, dt) => {
    still = moved || touching ? 0 : still + dt;
    if (still < SETTLE_AFTER) return;
    still = -Infinity; // until the next move
    const gap = halfway.find(([from, to]) => scroll > from + 2 && scroll < to - 2);
    if (!gap) return;
    const [from, to] = gap;
    const nearer = scroll - from < to - scroll ? from : to;
    lenis.scrollTo(root.getBoundingClientRect().top + window.scrollY + nearer, { duration: 0.8 });
  };

  let last = performance.now();
  let raf = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    lenis.raf(now);
    if (!visible) return;

    const next = clamp(-root.getBoundingClientRect().top, 0, Math.max(1, height - unit));
    const moved = scroll === null || Math.abs(next - scroll) > 0.05;
    scroll = next;
    settle(moved, dt);
    if (isNear(watch, 4)) clockwork.load();
    playFilm(story, now / 1000, dt);
    playFilm(watch, now / 1000, dt);
    playLoose(dt);
    moveRail(dt);
    if (moved || dirty) {
      parallax.forEach(({ el, top }) => {
        el.style.transform = `translate3d(0, ${(top - scroll - unit * 0.5) * Number(el.dataset.parallax)}px, 0)`;
      });
    }
    dirty = false;
  };

  const touchEvents = ['touchstart', 'touchend', 'touchcancel'];
  touchEvents.forEach((name) => window.addEventListener(name, onTouch, { passive: true }));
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
    lenis.destroy();
    touchEvents.forEach((name) => window.removeEventListener(name, onTouch));
    window.removeEventListener('resize', measure);
    resize.disconnect();
    seen.disconnect();
    gold.dispose();
    clockwork.dispose();
  };
}
