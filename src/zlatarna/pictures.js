import { asset } from './content.js';
import { smooth } from './math.js';

const SHARPEST_GOLD = 1400; // px, the most that the 3D picture is high
export const RING_FRAMES = 100;
export const WATCH_FRAMES = 66;
const MOST_SPARKS = 34;
const kept = (phone) => (phone ? 24 : 44); // unpacked pictures: more is smoother and takes more memory

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

/** A film in 3D. Without WebGL it is the stop motion film from `json`. make(onLost) returns the 3D scene. */
function createSource(frames, json, make) {
  let live = null;
  let started = false;
  let gone = false;
  const usePictures = (reason) => {
    if (gone) return;
    console.warn('No 3D, showing the pictures:', reason);
    live = null;
    frames.load(asset(json));
  };
  return {
    get live() {
      return live;
    },
    async load() {
      if (started) return;
      started = true;
      try {
        const made = await make(usePictures);
        if (gone) return made.dispose();
        live = made;
        frames.onReady();
      } catch (error) {
        usePictures(error);
      }
    },
    picture: (film, direction, phone) => frames.get(Math.round(film * (frames.count - 1)), direction, kept(phone)),
    clear: () => frames.clear(),
    dispose() {
      gone = true;
      live?.dispose();
      frames.clear();
    },
  };
}

export const createGoldSource = (frames) => createSource(frames, 'vera.json', async (onLost) => (await import('./gold-3d.js')).createGold3d(onLost));
export const createWatchSource = (frames) => createSource(frames, 'sat.json', async (onLost) => (await import('./watch-3d.js')).createWatch3d(onLost));

// The gold: background glow, the current picture and sparks
export function createGold(canvas, source) {
  const c = canvas.getContext('2d');
  const blur = Object.assign(document.createElement('canvas'), { width: 28, height: 28 });
  const blurred = blur.getContext('2d');
  blurred.imageSmoothingQuality = 'high';
  // Shrunk in two steps: in one step a thin rod falls apart into blots
  const small = Object.assign(document.createElement('canvas'), { width: 160, height: 160 });
  const shrunk = small.getContext('2d');
  shrunk.imageSmoothingQuality = 'high';
  let sparks = [];

  const drawSparks = (heat, x, y, size, stretch, time, dt) => {
    if (heat > 0.25 && sparks.length < MOST_SPARKS && Math.random() < 0.3 * heat) {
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
    // The long rod needs room between the text and the edge of the screen
    const long = smooth(0.02, 0.16, film) * (1 - smooth(0.24, 0.42, film));
    const x = phone ? width * 0.5 : width * (0.705 - 0.025 * long);
    const y = phone ? unit * (0.35 + 0.02 * long) : unit * (0.52 - 0.02 * long);
    const size = phone ? Math.min(width * 1.12, unit * 0.62) : Math.min(unit * 0.99, width * 0.6);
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

    const picture = source.live?.draw(film, Math.round(Math.min(size * dpr, SHARPEST_GOLD))) ?? source.picture(film, direction, phone);
    if (picture) {
      if (heat > 0.02) {
        const side = picture.height;
        shrunk.clearRect(0, 0, 160, 160);
        shrunk.drawImage(picture, (picture.width - side) / 2, 0, side, side, 0, 0, 160, 160);
        blurred.clearRect(0, 0, 28, 28);
        blurred.drawImage(small, 4, 4, 20, 20);
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.42 * heat * flicker;
        c.drawImage(blur, x - size * 0.7, y - size * 0.7, size * 1.4, size * 1.4);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
      }
      const wide = (size * picture.width) / picture.height;
      c.drawImage(picture, x - wide / 2, y - size / 2, wide, size);
    }
    drawSparks(heat, x, y, size, smooth(0.02, 0.16, film), time, dt);
  };
}

export function createWatch(canvas, source) {
  const c = canvas.getContext('2d');
  return ({ film, direction, phone, time }) => {
    const { width, height } = canvas;
    const size = phone ? Math.min(width * 1.12, height * 1.05) : Math.min(width * 1.06, height * 1.12);
    if (source.live) {
      const picture = source.live.draw(film, { width, height, size, time });
      c.clearRect(0, 0, width, height);
      c.drawImage(picture, 0, 0);
      return;
    }
    const picture = source.picture(film, direction, phone);
    if (!picture) return;
    c.clearRect(0, 0, width, height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(picture, (width - size) / 2, (height - size) / 2, size, size);
  };
}
