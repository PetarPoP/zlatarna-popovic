import { CircleGeometry, CylinderGeometry, DirectionalLight, Group, MathUtils, Mesh, MeshStandardMaterial, PCFShadowMap, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pose, smooth } from './math.js';
import { GOLD, createStage } from './stage-3d.js';
import { crown, dialPicture, gear, hand, hourMarks, leatherPicture, lugs, platePicture, stitches, strap, strapPins, turned } from './watch-parts.js';

// The watch in real 3D. Its parts float above the case and come down one after another.

// How the whole watch lies, measured on the first film of it. The time is 0 to 65.
// up: degrees that we look down on it (90 = straight at the dial), turn: degrees clockwise,
// size and y: radius of the case and place, in parts of the picture's height
const VIEW = {
  fields: ['up', 'turn', 'size', 'y'],
  rows: [
    [0, 19, 31, 0.186, -0.15],
    [12, 23, 21, 0.19, -0.13],
    [30, 34, 3, 0.225, -0.05],
    [39, 41, -6, 0.262, -0.01],
    [49, 49, -7, 0.3, 0.004],
    [65, 74, 0, 0.306, 0],
  ],
};

// Which part comes down when: [name, start, end, how high it floats (1 = radius of the case)]
const LANDINGS = [
  ['movement', 1, 13, 0.5],
  ['dial', 14, 27, 1.2],
  ['hands', 20, 33, 1.72],
  ['bezel', 26, 40, 2.15],
  ['glass', 32, 47, 2.62],
];

// [x, y, radius, teeth, height, turns per second]
const GEARS = [
  [-0.3, 0.3, 0.3, 60, 0.05, 0.05],
  [0.055, 0.02, 0.17, 34, 0.08, -0.088],
  [0.4, 0.2, 0.22, 44, 0.05, 0.068],
  [-0.22, -0.32, 0.23, 46, 0.05, 0.065],
];
const BALANCE = [0.32, -0.34, 0.16];
const DIAL_RADIUS = 0.8;
// The time on the watch: 10:08
const HOUR_TURN = -MathUtils.degToRad(304);
const MINUTE_TURN = -MathUtils.degToRad(50);

const metal = (color, roughness) => new MeshStandardMaterial({ color, metalness: 1, roughness });

async function createMaterials() {
  return {
    gold: metal(GOLD, 0.13),
    satin: metal(GOLD, 0.3),
    steel: metal('#c8ccca', 0.25),
    plate: new MeshStandardMaterial({ map: platePicture(), color: '#b4b8b6', metalness: 0.85, roughness: 0.42, envMapIntensity: 0.5 }),
    blue: metal('#2348c8', 0.2),
    ruby: new MeshStandardMaterial({ color: '#c01830', roughness: 0.12, emissive: '#4a0410' }),
    dial: new MeshStandardMaterial({ map: await dialPicture(DIAL_RADIUS), metalness: 0.5, roughness: 0.55, envMapIntensity: 0.22 }),
    green: new MeshStandardMaterial({ color: '#0d4433', metalness: 0.6, roughness: 0.35 }),
    leather: new MeshStandardMaterial({ map: leatherPicture(), roughness: 0.6, envMapIntensity: 0.6 }),
    thread: new MeshStandardMaterial({ color: '#d9bf9c', roughness: 0.8 }),
    glass: new MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.02, transparent: true, opacity: 0.07, depthWrite: false }),
    glassEdge: new MeshStandardMaterial({ color: '#dfeee8', metalness: 1, roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false }),
  };
}

function createParts(m) {
  const part = (...meshes) => {
    const group = new Group();
    meshes.forEach(([geometry, material, x = 0, y = 0, z = 0]) => {
      const mesh = new Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = !material.transparent;
      group.add(mesh);
    });
    return group;
  };
  const disc = (radius, high) => new CylinderGeometry(radius, radius, high, 32).rotateX(Math.PI / 2);

  const halfStrap = (length, radius) => [[strap(length, radius), m.leather], [stitches(length, radius), m.thread]];
  const lowerStrap = part(...halfStrap(5, 2.15));
  lowerStrap.rotation.z = Math.PI;
  const body = part(
    [turned([[0.93, -0.17], [1, -0.1], [1, 0.05], [0.955, 0.1], [0.84, 0.1], [0.84, -0.17]], 0.025), m.gold],
    [lugs(), m.gold],
    [crown(), m.gold],
    [strapPins(), m.steel],
    ...halfStrap(2.5, 1.5),
  );
  body.add(lowerStrap);

  const screws = [20, 75, 140, 200, 262, 320].map((a) => disc(0.036, 0.03).translate(0.7 * Math.cos(MathUtils.degToRad(a)), 0.7 * Math.sin(MathUtils.degToRad(a)), 0.012));
  const jewels = [...GEARS, [...BALANCE, 0, 0.07]].map(([x, y, , , high]) => disc(0.03, 0.03).translate(x, y, high + 0.045));
  const cups = GEARS.map(([x, y, , , high]) => new TorusGeometry(0.036, 0.011, 10, 28).translate(x, y, high + 0.048));
  const movement = part(
    [turned([[0.79, -0.05], [0.79, 0], [0, 0]], 0.012, false), m.plate],
    [mergeGeometries(screws), m.blue],
    [mergeGeometries(jewels), m.ruby],
    [mergeGeometries(cups), m.gold],
  );
  const wheels = GEARS.map(([x, y, radius, teeth, high]) => {
    const wheel = part([gear(radius, teeth, 0.035), m.satin]);
    wheel.position.set(x, y, high);
    movement.add(wheel, part([disc(0.02, high + 0.06), m.steel, x, y, high / 2]));
    return wheel;
  });
  const balance = part([new TorusGeometry(BALANCE[2], 0.016, 12, 48), m.gold], [new CylinderGeometry(0.012, 0.012, BALANCE[2] * 2, 10), m.gold]);
  balance.position.set(BALANCE[0], BALANCE[1], 0.07);
  movement.add(balance);

  const face = new CircleGeometry(DIAL_RADIUS, 96);
  const dial = part(
    [face, m.dial],
    [turned([[DIAL_RADIUS, -0.02], [0.825, -0.02], [0.825, 0.085], [DIAL_RADIUS, 0.085]], 0.006), m.green],
    [new CircleGeometry(0.825, 96).rotateY(Math.PI), m.green, 0, 0, -0.02],
    [hourMarks(), m.gold],
    [new TorusGeometry(0.192, 0.006, 10, 72), m.gold, 0, -0.36, 0.002],
  );

  const second = part([hand(0.14, 0.008, 0.04), m.gold], [disc(0.016, 0.016), m.gold, 0, 0, 0.006]);
  second.position.set(0, -0.36, 0.012);
  const hour = part([hand(0.43, 0.034, 0.12), m.gold]);
  hour.position.z = 0.03;
  hour.rotation.z = HOUR_TURN;
  const minute = part([hand(0.68, 0.028, 0.13), m.gold]);
  minute.position.z = 0.052;
  minute.rotation.z = MINUTE_TURN;
  const hands = part([disc(0.038, 0.05), m.gold, 0, 0, 0.058]);
  hands.add(hour, minute, second);

  return {
    body,
    movement,
    dial,
    hands,
    bezel: part([turned([[0.945, 0], [0.93, 0.05], [0.87, 0.1], [0.805, 0.085], [0.805, 0]], 0.022), m.gold]),
    glass: part([new CircleGeometry(0.805, 96), m.glass], [new TorusGeometry(0.8, 0.006, 8, 96), m.glassEdge]),
    moving: { wheels, balance, second },
  };
}

const REST = { movement: -0.13, dial: 0.045, hands: 0.045, bezel: 0.1, glass: 0.175 }; // z of each part in the watch

function addLamp(stage) {
  const lamp = new DirectionalLight('#fff1dc', 1.2);
  lamp.position.set(-0.7, 1.5, 1.6);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 4;
  lamp.shadow.normalBias = 0.004;
  Object.assign(lamp.shadow.camera, { left: -0.6, right: 0.6, top: 0.6, bottom: -0.6, near: 0.5, far: 4 });
  stage.renderer.shadowMap.enabled = true;
  stage.renderer.shadowMap.type = PCFShadowMap;
  stage.scene.add(lamp);
}

export async function createWatch3d(onLost) {
  const materials = await createMaterials();
  const stage = createStage({ view: 24, onLost });
  const { moving, ...parts } = createParts(materials);
  const watch = new Group();
  watch.add(...Object.values(parts));
  stage.scene.add(watch);
  stage.scene.environmentIntensity = 0.8;
  addLamp(stage);

  const draw = (film, { width, height, size, time }) => {
    stage.fit(width, height, size);
    const at = film * 65;
    const view = pose(VIEW, at);
    watch.rotation.set(MathUtils.degToRad(view.up - 90), 0, -MathUtils.degToRad(view.turn));
    watch.scale.setScalar(view.size);
    watch.position.y = view.y;
    LANDINGS.forEach(([name, start, end, high]) => {
      parts[name].position.z = REST[name] + high * (1 - smooth(start, end, at));
    });
    moving.wheels.forEach((wheel, i) => {
      wheel.rotation.z = time * GEARS[i][5] * Math.PI * 2;
    });
    moving.balance.rotation.z = Math.sin(time * 9) * 1.3;
    moving.second.rotation.z = (-time / 60) * Math.PI * 2;
    return stage.render();
  };

  // Everything slow happens now, before the watch is on the screen
  draw(0, { width: 64, height: 64, size: 64, time: 0 });
  return { draw, dispose: stage.dispose };
}
