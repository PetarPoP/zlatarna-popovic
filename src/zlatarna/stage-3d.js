import { ACESFilmicToneMapping, BackSide, Color, Float32BufferAttribute, MathUtils, Mesh, MeshBasicMaterial, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, WebGLRenderer } from 'three';

// The jeweller's studio, the same for the rings and the watch: light, camera and the picture.

export const GOLD = new Color('#e6a158');

// What the metal mirrors: a room that is bright above and dark below...
const SKY = [[-1, 0.3], [-0.75, 0.12], [-0.3, 0.07], [0.05, 0.2], [0.4, 0.55], [1, 0.95]]; // [height, light]
// ...with lamps: direction in degrees (turn, height), size and light
const LAMPS = [
  [0, 48, 5, 2, 7],
  [-62, 12, 1.6, 6, 6],
  [62, 12, 1.6, 6, 6],
  [-22, 14, 1, 1, 7],
  [20, 20, 1, 1, 7],
  [8, 2, 0.8, 0.8, 5],
  [180, 40, 6, 3, 5],
  [130, 5, 1.6, 5, 5],
  [-130, 5, 1.6, 5, 5],
  [0, -58, 5, 1.6, 1.4],
];

const lightAt = (height) => {
  const i = Math.max(1, SKY.findIndex(([h]) => h >= height));
  const [[low, dark], [high, bright]] = [SKY[i - 1], SKY[i]];
  return dark + ((bright - dark) * (height - low)) / (high - low);
};

function createStudio() {
  const studio = new Scene();
  const dome = new SphereGeometry(10, 48, 48);
  const { position } = dome.attributes;
  const colors = Array.from({ length: position.count }, (_, i) => Array(3).fill(lightAt(MathUtils.clamp(position.getY(i) / 10, -1, 1)))).flat();
  dome.setAttribute('color', new Float32BufferAttribute(colors, 3));
  studio.add(new Mesh(dome, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));
  for (const [turn, height, wide, high, light] of LAMPS) {
    const lamp = new Mesh(new PlaneGeometry(wide, high), new MeshBasicMaterial({ color: new Color().setScalar(light) }));
    lamp.position.setFromSphericalCoords(8, MathUtils.degToRad(90 - height), MathUtils.degToRad(turn));
    lamp.lookAt(0, 0, 0);
    studio.add(lamp);
  }
  return studio;
}

/**
 * view: how wide the camera sees, in degrees; up: how many degrees above the scene it stands.
 * onLost runs when the browser takes the graphics card away, for example on a phone after a long break.
 */
export function createStage({ view, up = 0, onLost }) {
  // The picture is kept, because it is copied again while nothing moves
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  const canvas = renderer.domElement;
  canvas.addEventListener('webglcontextlost', onLost);
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  const rooms = new PMREMGenerator(renderer);
  scene.environment = rooms.fromScene(createStudio(), 0.01).texture;
  rooms.dispose();

  // One unit in the middle of the scene is `size` pixels high in the picture
  const half = Math.tan(MathUtils.degToRad(view / 2));
  const camera = new PerspectiveCamera(view, 1, 0.1, 20);
  camera.position.setFromSphericalCoords(0.5 / half, MathUtils.degToRad(90 - up), 0);
  camera.lookAt(0, 0, 0);
  let fitted = '';

  return {
    canvas,
    renderer,
    scene,
    fit(width, height, size) {
      const next = `${width} ${height} ${size}`;
      if (next === fitted) return;
      fitted = next;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = 2 * MathUtils.radToDeg(Math.atan((half * height) / size));
      camera.updateProjectionMatrix();
    },
    render() {
      renderer.render(scene, camera);
      return canvas;
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost);
      scene.environment.dispose();
      renderer.dispose();
    },
  };
}
