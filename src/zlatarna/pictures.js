import { smooth } from './math.js';

export const RING_FRAMES = 100;
export const WATCH_FRAMES = 66;
const MOST_SPARKS = 34;
const kept = (phone) => (phone ? 24 : 44); // unpacked pictures: more is smoother and takes more memory

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// The gold: background glow, the current picture and sparks
export function createGold(canvas, frames) {
  const c = canvas.getContext('2d');
  const blur = Object.assign(document.createElement('canvas'), { width: 28, height: 28 });
  const blurred = blur.getContext('2d');
  blurred.imageSmoothingQuality = 'high';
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

    const picture = frames.get(Math.round(film * (RING_FRAMES - 1)), direction, kept(phone));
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

export function createWatch(canvas, frames) {
  const c = canvas.getContext('2d');
  return ({ film, direction, phone }) => {
    const picture = frames.get(Math.round(film * (WATCH_FRAMES - 1)), direction, kept(phone));
    if (!picture) return;
    const { width, height } = canvas;
    const size = phone ? Math.min(width * 1.12, height * 1.05) : Math.min(width * 1.06, height * 1.12);
    c.clearRect(0, 0, width, height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(picture, (width - size) / 2, (height - size) / 2, size, size);
  };
}
