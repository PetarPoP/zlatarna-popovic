import { BufferAttribute, BufferGeometry } from 'three';

// One piece of gold that can be a ball, a rod, an open ring and a wedding band: a bar with
// rounded ends that is bent along an arc. Lengths are in parts of the picture's height.

const CAP = 14; // steps along each rounded end
const BODY = 180; // steps between the ends
const AROUND = 64; // steps around the bar
const ALONG = CAP * 2 + BODY;

const power = (x, e) => Math.sign(x) * Math.abs(x) ** e;

export function createShape() {
  const count = (ALONG + 1) * (AROUND + 1);
  const position = new BufferAttribute(new Float32Array(count * 3), 3);
  const normal = new BufferAttribute(new Float32Array(count * 3), 3);
  const index = [];
  for (let i = 0; i < ALONG; i++) {
    for (let j = 0; j < AROUND; j++) {
      const a = i * (AROUND + 1) + j;
      const b = a + AROUND + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position', position);
  geometry.setAttribute('normal', normal);

  /** Where step i is along the bar (-1 to 1), and how open the rounded end is there (0 tip, 1 full). */
  const alongAt = (i, cap) => {
    const fromEnd = Math.min(i, ALONG - i);
    const side = i < ALONG / 2 ? -1 : 1;
    if (fromEnd <= CAP) {
      const angle = (fromEnd / CAP) * (Math.PI / 2);
      return { u: side * (1 - cap * (1 - Math.cos(angle))), open: Math.sin(angle), tip: side * Math.cos(angle) };
    }
    return { u: (1 - cap) * (((i - CAP) / BODY) * 2 - 1), open: 1, tip: 0 };
  };

  /**
   * length: end to end along the arc; bend: how much of a circle it makes, in radians;
   * thick, wide: half the size across; square: 1 = round, smaller = flatter sides; fused: 1 = the ends are one.
   */
  const set = ({ length, bend, thick, wide, square, fused }) => {
    const half = length / 2;
    const cap = Math.min(1, thick / half) * (1 - fused);
    const radius = bend > 1e-4 ? length / bend : 1e4;
    const middle = (radius * (1 - Math.cos(bend / 2))) / 2;
    let k = 0;
    for (let i = 0; i <= ALONG; i++) {
      const { u, open, tip } = alongAt(i, cap);
      const size = open + (1 - open) * fused;
      const lean = tip * (1 - fused);
      const angle = (u * half) / radius;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      for (let j = 0; j <= AROUND; j++, k++) {
        const t = (j / AROUND) * Math.PI * 2;
        const inward = thick * size * power(Math.cos(t), square);
        const across = wide * size * power(Math.sin(t), square);
        position.setXYZ(k, (radius - inward) * sin, radius - (radius - inward) * cos - middle, across);

        const nIn = power(Math.cos(t), 2 - square) / thick;
        const nAcross = power(Math.sin(t), 2 - square) / wide;
        const n = Math.sqrt(1 - lean * lean) / Math.hypot(nIn, nAcross);
        normal.setXYZ(k, -nIn * n * sin + lean * cos, nIn * n * cos + lean * sin, nAcross * n);
      }
    }
    position.needsUpdate = true;
    normal.needsUpdate = true;
  };

  return { geometry, set };
}
