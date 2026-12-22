import { clamp, smooth } from './math.js';

const LINES = [0.18, 0.52, 0.86, 0.52]; // dark needed for each of the four rows of a line

// Turns a photo into fine burned lines and draws them on a round canvas.
// Everything happens in the browser, the photo is not sent anywhere.
export function createPhotoEngraver(canvas) {
  const size = Math.round(clamp(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1), 420, 1000));
  const surface = () => Object.assign(document.createElement('canvas'), { width: size, height: size });
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const photo = surface().getContext('2d', { willReadFrequently: true });
  const engraving = surface();
  const middle = size / 2;
  let image = null;
  let zoom = 1;
  let x = 0;
  let y = 0;

  const engrave = () => {
    if (!image) return;
    const scale = Math.max(size / image.width, size / image.height) * zoom;
    const w = image.width * scale;
    const h = image.height * scale;
    x = clamp(x, (size - w) / 2, (w - size) / 2);
    y = clamp(y, (size - h) / 2, (h - size) / 2);
    photo.fillStyle = '#fff';
    photo.fillRect(0, 0, size, size);
    photo.imageSmoothingQuality = 'high';
    photo.drawImage(image, middle - w / 2 + x, middle - h / 2 + y, w, h);

    const pixels = photo.getImageData(0, 0, size, size);
    const { data } = pixels;
    const light = new Float32Array(size * size);
    const histogram = new Uint32Array(256);
    for (let i = 0; i < light.length; i++) {
      light[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
      histogram[light[i] | 0]++;
    }
    // Stretch contrast: ignore the darkest 1.5 % and the lightest 3 %
    let dark = 0;
    let bright = 255;
    for (let n = 0; n < light.length * 0.015; dark++) n += histogram[dark];
    for (let n = 0; n < light.length * 0.03; bright--) n += histogram[bright];
    const range = Math.max(24, bright - dark);

    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        const i = row * size + column;
        const depth = (1 - clamp((light[i] - dark) / range)) ** 1.05;
        const line = clamp((depth * 1.12 - LINES[row % 4]) * 3.4 + 0.5);
        const edge = 1 - smooth(0.93, 0.985, Math.hypot(column - middle, row - middle) / middle);
        data[i * 4] = 62;
        data[i * 4 + 1] = 27;
        data[i * 4 + 2] = 6;
        data[i * 4 + 3] = 255 * clamp(line * 0.8 + depth * 0.16, 0, 0.94) * edge;
      }
    }
    engraving.getContext('2d').putImageData(pixels, 0, 0);
  };

  return {
    setImage(next) {
      image = next;
      zoom = 1;
      x = y = 0;
      engrave();
    },
    setZoom(next) {
      zoom = next;
      engrave();
    },
    // Distance in screen pixels
    move(dx, dy) {
      const scale = size / canvas.getBoundingClientRect().width;
      x += dx * scale;
      y += dy * scale;
      engrave();
    },
    // 0 = empty gold, 1 = finished, between them the laser is working
    reveal(t) {
      const row = Math.round(size * t);
      c.clearRect(0, 0, size, size);
      if (row > 0) c.drawImage(engraving, 0, 0, size, row, 0, 0, size, row);
      if (t <= 0.005 || t >= 0.995) return;
      const reach = Math.sqrt(Math.max(0, middle ** 2 - (row - middle) ** 2));
      const spot = middle + reach * 0.96 * Math.sin(t * 190);
      const glow = c.createRadialGradient(spot, row, 0, spot, row, 62);
      glow.addColorStop(0, '#fff');
      glow.addColorStop(0.12, 'rgba(255, 225, 165, .95)');
      glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
      c.fillStyle = 'rgba(255, 200, 120, .55)';
      c.fillRect(middle - reach, row - 1, reach * 2, 2);
      c.fillStyle = glow;
      c.beginPath();
      c.arc(spot, row, 62, 0, 7);
      c.fill();
    },
  };
}
