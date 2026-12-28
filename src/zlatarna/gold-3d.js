import { Color, Group, MathUtils, Mesh, MeshStandardMaterial } from 'three';
import { firstPiece, secondPiece } from './gold-poses.js';
import { createShape } from './gold-shape.js';
import { smooth } from './math.js';
import { GOLD, createStage } from './stage-3d.js';

// The gold in real 3D: every moment of the film is drawn when it is needed, so it moves as smoothly as the screen.

/** The picture is wider than it is high, so that the second ring can come from the side. */
const WIDE = 1.7;
const SECOND_NEARER = 0.35;

const WHITE_HOT = new Color('#ff8f14');
const RED_HOT = new Color('#ee4e00');

function createPiece(scene, material) {
  const shape = createShape();
  const mesh = new Mesh(shape.geometry, material);
  mesh.frustumCulled = false;
  const turned = new Group();
  turned.add(mesh);
  scene.add(turned);
  return {
    group: turned,
    set(pose, z) {
      shape.set(pose);
      mesh.rotation.x = MathUtils.degToRad(pose.tilt);
      turned.rotation.y = MathUtils.degToRad(pose.turn);
      turned.position.set(pose.x, pose.y, z);
    },
  };
}

export function createGold3d(onLost) {
  const stage = createStage({ view: 14, up: 13.5, onLost });
  const { scene } = stage;
  const material = new MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.1 });
  const first = createPiece(scene, material);
  const second = createPiece(scene, material);
  let drawn = '';

  return {
    /** film: 0 to 1; size: height of the picture in pixels. */
    draw(film, size) {
      const next = `${film} ${size}`;
      if (next === drawn) return stage.canvas;
      drawn = next;
      stage.fit(Math.round(size * WIDE), size, size);
      const time = film * 99;
      first.set(firstPiece(time), 0);
      const other = secondPiece(time);
      second.group.visible = other !== null;
      if (other) second.set(other, SECOND_NEARER);

      const heat = 1 - smooth(26, 50, time);
      material.emissive.lerpColors(RED_HOT, WHITE_HOT, 1 - smooth(24, 42, time));
      material.emissiveIntensity = heat * 0.95;
      scene.environmentIntensity = 1 - 0.35 * heat; // glowing metal mirrors less
      return stage.render();
    },
    dispose: stage.dispose,
  };
}
