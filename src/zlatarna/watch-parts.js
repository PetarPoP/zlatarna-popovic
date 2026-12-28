import { BoxGeometry, BufferGeometry, CanvasTexture, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, MathUtils, Path, RepeatWrapping, SRGBColorSpace, Shape, Vector2 } from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { smooth } from './math.js';

// Shapes and pictures of the watch parts. The case has a radius of 1, the dial looks along z, 12 o'clock is up (y).

const FULL = Math.PI * 2;

/** Something turned on a lathe. points: [radius, z] around the profile, up on the outer side; soft: how round the corners are. */
export function turned(points, soft, closed = true) {
  const corner = (i) => new Vector2(...points[(i + points.length) % points.length]);
  const profile = points.flatMap((_, i) => {
    const at = corner(i);
    if (!closed && (i === 0 || i === points.length - 1)) return [at];
    const toward = (other) => at.clone().add(other.sub(at).setLength(soft));
    const [from, to] = [toward(corner(i - 1)), toward(corner(i + 1))];
    return [0, 0.25, 0.5, 0.75, 1].map((t) => from.clone().lerp(at, t).lerp(at.clone().lerp(to, t), t));
  });
  if (closed) profile.push(profile[0].clone());
  return new LatheGeometry(profile, 128).rotateX(Math.PI / 2);
}

const extruded = (shape, depth, bevel, steps = 2) =>
  new ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: steps, curveSegments: 16 }).translate(0, 0, bevel);

/** A gear with spokes, from z = 0 up. */
export function gear(radius, teeth, depth, spokes = 4) {
  const shape = new Shape();
  const low = radius * (1 - 3.2 / teeth);
  for (let i = 0; i < teeth; i++) {
    [[0, low], [0.3, low], [0.42, radius], [0.68, radius], [0.8, low]].forEach(([part, r], k) => {
      const angle = ((i + part) / teeth) * FULL;
      shape[i + k === 0 ? 'moveTo' : 'lineTo'](r * Math.cos(angle), r * Math.sin(angle));
    });
  }
  const rim = radius * 0.74;
  const hub = radius * 0.26;
  for (let i = 0; i < spokes; i++) {
    const [from, to] = [(i / spokes) * FULL, ((i + 1) / spokes) * FULL];
    const hole = new Path();
    hole.absarc(0, 0, rim, from + 0.11, to - 0.11, false);
    hole.absarc(0, 0, hub, to - 0.32, from + 0.32, true);
    shape.holes.push(hole);
  }
  return extruded(shape, depth, 0.004, 1);
}

/** The knob on the side, along x. */
export function crown() {
  const shape = new Shape();
  const steps = 26 * 6;
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * FULL;
    const r = 0.092 + 0.007 * Math.cos(angle * 26);
    shape[i ? 'lineTo' : 'moveTo'](r * Math.cos(angle), r * Math.sin(angle));
  }
  const knob = extruded(shape, 0.13, 0.014).rotateY(Math.PI / 2).translate(1.03, 0, -0.03);
  const stem = new CylinderGeometry(0.05, 0.05, 0.1, 24).rotateZ(Math.PI / 2).translate(1, 0, -0.03).toNonIndexed();
  return mergeGeometries([knob, stem]);
}

/** Four horns that hold the strap. */
export function lugs() {
  const side = new Shape(); // seen from the side: x is away from the middle, y is up
  side.moveTo(0.7, 0.085);
  side.bezierCurveTo(0.92, 0.1, 1.1, 0.05, 1.21, -0.13);
  side.bezierCurveTo(1.23, -0.19, 1.15, -0.21, 1.12, -0.17);
  side.bezierCurveTo(1.04, -0.09, 0.9, -0.1, 0.7, -0.1);
  const one = toCreasedNormals(extruded(side, 0.1, 0.03, 4), 0.6).translate(0, 0, -0.05).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
  const four = [-0.545, 0.545].flatMap((x) => [one.clone().translate(x, 0, 0), one.clone().rotateZ(Math.PI).translate(x, 0, 0)]);
  return mergeGeometries(four);
}

export const strapPins = () =>
  mergeGeometries([-1, 1].map((side) => new CylinderGeometry(0.018, 0.018, 1.05, 12).rotateZ(Math.PI / 2).translate(0, side * 1.13, -0.12)));

/** The gold marks for the hours; at 6 is the small dial. */
export function hourMarks() {
  const mark = (hour, x) => new BoxGeometry(0.034, 0.2, 0.024).translate(x, 0.635, 0.012).rotateZ((-hour / 12) * FULL);
  const single = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11].map((hour) => mark(hour, 0));
  return mergeGeometries([...single, mark(0, -0.023), mark(0, 0.023)]);
}

/** A hand like a long leaf, with a ridge along the middle. It points up. */
export function hand(length, wide, tail) {
  const outline = [[0, -tail], [wide * 0.62, -tail], [wide * 0.42, 0], [wide, length * 0.3], [0, length]];
  const height = wide * 0.55;
  const points = [];
  const add = (...corners) => corners.forEach(([x, y, z]) => points.push(x, y, z));
  for (let i = 1; i < outline.length - 1; i++) {
    const [[x1, y1], [x2, y2]] = [outline[i], outline[i + 1]];
    add([x1, y1, 0], [x2, y2, 0], [0, y1, height]);
    if (i < outline.length - 2) add([x2, y2, 0], [0, y2, height], [0, y1, height]);
    add([-x1, y1, 0], [0, y1, height], [-x2, y2, 0]);
    if (i < outline.length - 2) add([-x2, y2, 0], [0, y1, height], [0, y2, height]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const STRAP = { start: 1.04, z: -0.13, half: 0.455, thick: 0.055 };

/** Where the strap is after `along`: it goes straight at first and then around the wrist. */
function strapAt(along, radius) {
  const angle = Math.max(0, along - 0.12) / radius;
  const straight = Math.min(along, 0.12);
  return {
    y: STRAP.start + straight + radius * Math.sin(angle),
    z: STRAP.z - radius * (1 - Math.cos(angle)),
    angle,
  };
}
const strapHalf = (along) => STRAP.half * (0.84 + 0.16 * smooth(-0.02, 0.13, along)) * (1 - 0.13 * smooth(0.3, 3, along));

/** Half of the strap, at 12 o'clock. radius: how tightly it goes around the wrist. */
export function strap(length, radius) {
  const across = 40;
  const steps = 120;
  const position = [];
  const uv = [];
  const index = [];
  for (let i = 0; i <= steps; i++) {
    const along = length * (i / steps) ** 1.4;
    const { y, z, angle } = strapAt(along, radius);
    const half = strapHalf(along);
    const thick = i === 0 || i === steps ? 0 : STRAP.thick * smooth(-0.03, 0.04, along);
    for (let j = 0; j <= across; j++) {
      const t = (j / across) * FULL;
      const x = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.22 * half;
      const up = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.5 * thick;
      position.push(x, y + up * Math.sin(angle), z + up * Math.cos(angle));
      uv.push(x, along);
      if (i === steps || j === across) continue;
      const a = i * (across + 1) + j;
      const b = a + across + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** The thread along both edges of that half. */
export function stitches(length, radius) {
  const all = [];
  for (let along = 0.16; along < length; along += 0.086) {
    const { y, z, angle } = strapAt(along, radius);
    const x = strapHalf(along) - 0.055;
    const up = STRAP.thick * 0.98;
    for (const side of [-x, x]) {
      all.push(new BoxGeometry(0.014, 0.052, 0.012).rotateX(-angle).translate(side, y + up * Math.sin(angle), z + up * Math.cos(angle)));
    }
  }
  return mergeGeometries(all);
}

function paint(size, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  draw(canvas.getContext('2d'));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const shine = (c, x, y, turn, lights) => {
  const fill = c.createConicGradient(MathUtils.degToRad(turn), x, y);
  lights.forEach((color, i) => fill.addColorStop(i / (lights.length - 1), color));
  return fill;
};

/** The green face with everything that is printed on it. The picture is as wide as the dial. */
export async function dialPicture(radius) {
  await document.fonts.load('40px Forum', 'AUTOMATIC');
  const size = 1536;
  const unit = size / 2 / radius;
  return paint(size, (c) => {
    c.translate(size / 2, size / 2);
    c.fillStyle = shine(c, 0, 0, -70, ['#1d6a4f', '#0f4030', '#0d392b', '#1a6048', '#0e3e2f', '#0d392b', '#1d6a4f']);
    c.fillRect(-size, -size, size * 2, size * 2);
    const edge = c.createRadialGradient(0, 0, size * 0.3, 0, 0, size * 0.5);
    edge.addColorStop(0, 'rgba(3, 18, 13, 0)');
    edge.addColorStop(1, 'rgba(3, 18, 13, .55)');
    c.fillStyle = edge;
    c.fillRect(-size, -size, size * 2, size * 2);

    const ticks = (count, from, to, wide) => {
      for (let i = 0; i < count; i++) {
        c.rotate(FULL / count);
        c.fillRect(-wide / 2, -to, wide, to - from);
      }
    };
    c.fillStyle = '#dfe6dc';
    ticks(60, 0.745 * unit, 0.77 * unit, 4);
    ticks(12, 0.735 * unit, 0.775 * unit, 7);

    c.font = `${0.062 * unit}px Forum, serif`;
    c.letterSpacing = `${0.006 * unit}px`;
    c.textAlign = 'center';
    c.fillText('AUTOMATIC', 0, -0.27 * unit);

    c.translate(0, 0.36 * unit);
    c.beginPath();
    c.arc(0, 0, 0.19 * unit, 0, FULL);
    c.fillStyle = shine(c, 0, 0, -40, ['#17573f', '#08281d', '#17573f', '#08281d', '#17573f']);
    c.fill();
    c.fillStyle = '#dfe6dc';
    ticks(12, 0.15 * unit, 0.175 * unit, 3.5);
  });
}

/** Brushed steel under the gears. */
export const platePicture = () =>
  paint(1024, (c) => {
    c.fillStyle = shine(c, 512, 512, 20, ['#c9ccca', '#8d9290', '#d8dad8', '#959a98', '#c4c7c5', '#8d9290', '#c9ccca']);
    c.fillRect(0, 0, 1024, 1024);
    // Fine stripes, as in good movements
    for (let x = 0; x < 1024; x += 64) {
      const stripe = c.createLinearGradient(x, 0, x + 64, 0);
      stripe.addColorStop(0, 'rgba(255, 255, 255, .22)');
      stripe.addColorStop(1, 'rgba(40, 46, 44, .22)');
      c.fillStyle = stripe;
      c.fillRect(x, 0, 64, 1024);
    }
  });

export function leatherPicture() {
  // The same "random" stains on every visit
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const texture = paint(512, (c) => {
    c.fillStyle = '#4e2e1b';
    c.fillRect(0, 0, 512, 512);
    const stain = (r, color) => {
      const [x, y] = [random() * 512, random() * 512];
      // Drawn on every side too, so that the picture repeats without a seam
      for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
        const fill = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        fill.addColorStop(0, color);
        fill.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = fill;
        c.fillRect(0, 0, 512, 512);
      }
    };
    for (let i = 0; i < 26; i++) stain(40 + random() * 70, i % 2 ? 'rgba(34, 17, 10, .16)' : 'rgba(130, 80, 54, .12)');
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = random() < 0.5 ? 'rgba(30, 14, 8, .16)' : 'rgba(190, 140, 110, .08)';
      c.fillRect(random() * 512, random() * 512, 1 + random() * 2, 1 + random() * 2);
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}
