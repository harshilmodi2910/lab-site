// The 3D city on the roadmap page. Each stop is a hexagonal skyscraper beside a road,
// and the taller it is, the more hours the project takes. Loaded only on that page.
import {
  AdditiveBlending,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  EdgesGeometry,
  Fog,
  Group,
  HalfFloatType,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PerspectiveCamera,
  QuadraticBezierCurve3,
  Raycaster,
  Scene,
  Sprite,
  type ShaderMaterial,
  SpriteMaterial,
  type Texture,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { type SceneName, makeDrone, makeLandmark, makeRain, makeStepRing } from "./city-landmarks";
import {
  LANE,
  makeAntenna,
  makeCars,
  makeClouds,
  makeMoon,
  makeRoad,
  makeRoofKit,
  makeStreetside,
  makeSurroundings,
  makeWarning,
  makeWarnings,
} from "./city-street";
import {
  DETAIL,
  HAZE,
  crisp,
  makeBeacon,
  makeBeam,
  makeGlow,
  makeGround,
  makeRandom,
  makeSign,
  makeSky,
  makeSuburbs,
  makeTraffic,
  makeWindows,
} from "./city-parts";

export interface CityStop {
  id: string;
  number: number;
  title: string;
  phase: number;
  scene: SceneName; // the phase's landmark
  steps: boolean[]; // which steps are done
  hours: number;
  after: string[]; // ids of the stops it builds on
  icon: string; // the shapes inside a 24x24 SVG
  capstone: boolean;
  mission: boolean;
  done: boolean;
  postponed: boolean;
  color: string;
}

interface Options {
  stops: CityStop[];
  colors: { surface: string; line: string; text: string; signal: string; sky: string; violet: string };
  still: boolean; // the viewer asked for less motion
  quality: 1 | 2; // 2 adds reflections
  onPick: (number: number) => void;
  onThunder: () => void; // lightning has just flashed
}

const STEP = 10; // distance between stops
const PHASE_STEP = 17; // and across a phase gate
const INTRO = 2.6; // seconds
const TUBE = { steps: 600, sides: 6 };
const FLOOR = 0.42;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (value: number) => 1 - (1 - clamp(value)) ** 3;
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));
const heightOf = (hours: number) => 1.6 + hours * 0.32;

export function createCity(stage: HTMLElement, { stops, colors, still, quality, onPick, onThunder }: Options) {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  const canvas = renderer.domElement;
  const labels = document.createElement("div");
  labels.className = "labels";
  stage.prepend(canvas, labels);

  const scene = new Scene();
  scene.fog = new Fog(HAZE, 30, 105);
  const camera = new PerspectiveCamera(42, 1, 0.1, 300);
  camera.layers.enable(DETAIL);
  const ambient = new HemisphereLight("#8fb8ff", "#04070b", 0.8);
  scene.add(ambient);
  const surroundings = makeSurroundings(renderer);
  scene.environment = surroundings.texture;
  scene.environmentIntensity = 0.55;
  const sun = new DirectionalLight("#bcd6ff", 1.5);
  sun.position.set(-12, 18, 8);
  scene.add(sun);
  const { sky, mood } = makeSky(colors.signal, colors.text);
  const glowTexture = makeGlow();
  const clouds = makeClouds(mood);
  const moon = makeMoon(glowTexture);
  moon.position.set(48, 24, -195);
  sky.add(moon, clouds);
  scene.add(sky);

  // ---- The road ----
  let z = 0;
  const road = stops.map((stop, i) => {
    if (i > 0) z -= stops[i - 1].phase === stop.phase ? STEP : PHASE_STEP;
    return new Vector3(Math.sin(i * 0.62) * 3.6, 0.06, z);
  });
  const end = z;
  const lastStop = Math.max(1, stops.length - 1);
  const curve = new CatmullRomCurve3(road);
  // Use the plain parameter, so stop 5 of 25 is always at 4/24 of the way along.
  curve.getPointAt = (u, target) => curve.getPoint(u, target);
  curve.getTangentAt = (u, target) => curve.getTangent(u, target);
  const along = (stop: number, out = new Vector3()) => curve.getPoint(clamp(stop / lastStop), out);

  /** Like `along`, but the road carries on past the first and last stops, straightening out. */
  const beyond = (stop: number, out: Vector3) => {
    along(stop, out);
    const extra = stop < 0 ? stop * STEP : Math.max(0, stop - lastStop) * STEP;
    if (extra) out.x += Math.sign(extra) * (1 - Math.exp(-Math.abs(extra) / 5)) * (stop < 0 ? 1.1 : -0.6);
    out.z -= extra;
    return out;
  };
  scene.add(makeRoad(beyond, -4, lastStop + 11), makeStreetside(beyond, stops.length, glowTexture));

  const roadGeometry = (radius: number) => new TubeGeometry(curve, TUBE.steps, radius, TUBE.sides);
  scene.add(new Mesh(roadGeometry(0.06), new MeshBasicMaterial({ color: colors.line })));
  const lit = new Mesh(roadGeometry(0.07), new MeshBasicMaterial({ color: new Color(colors.text).multiplyScalar(0.6) }));
  scene.add(lit);

  const glow = (color: string, size: number, opacity: number) => {
    const sprite = new Sprite(
      new SpriteMaterial({ map: glowTexture, color, opacity, blending: AdditiveBlending, depthWrite: false, transparent: true }),
    );
    sprite.scale.setScalar(size);
    return sprite;
  };
  const drone = makeDrone(colors.text, colors.signal, colors.surface);
  const packet = drone.group;
  const shine = glow(colors.text, 2.2, 0.22);
  shine.material.depthTest = false; // or the ground would cut it in half
  packet.add(shine);
  scene.add(packet);

  // ---- Towers ----
  const random = makeRandom(23);
  const targets: Object3D[] = [];
  const roofKit = makeRoofKit();
  const metal = new MeshStandardMaterial({ color: "#36445a", roughness: 0.5, metalness: 0.5 });
  const warning = makeWarning();
  const towers = stops.map((stop, i) => {
    const height = heightOf(stop.hours);
    const radius = stop.capstone ? 2.1 : 1.45;
    const side = i % 2 ? 1 : -1;
    const group = new Group();
    group.position.set(road[i].x + side * (radius + 1.9), 0, road[i].z);

    const color = new Color(stop.color);
    const glass = new Color(colors.surface).lerp(color, 0.1);
    const windows = crisp(makeWindows(Math.round(height / FLOOR), [stop.color, stop.color, colors.text], stop.postponed ? 0.08 : 0.42, random));
    const wall = new MeshStandardMaterial({ color: glass, roughness: 0.18, metalness: 0.75, emissive: "#fff", emissiveMap: windows, emissiveIntensity: 0.7 });
    const deck = new MeshStandardMaterial({ color: glass, roughness: 0.6, metalness: 0.3, emissive: color, emissiveIntensity: 0.05 });
    const edge = new LineBasicMaterial({ color, transparent: true, opacity: stop.postponed ? 0.35 : 0.85 });

    // Taller towers step in as they rise. Together the tiers always add up to `height`.
    const steps = height > 7 ? [0, 0.58, 0.84, 1] : height > 3.6 ? [0, 0.72, 1] : [0, 1];
    for (let tier = 0; tier < steps.length - 1; tier++) {
      const low = steps[tier] * height;
      const tall = (steps[tier + 1] - steps[tier]) * height;
      const wide = radius * (1 - tier * 0.21);
      const shape = new CylinderGeometry(wide, wide, tall, 6).translate(0, low + tall / 2, 0);
      // Match the windows to real height, so floors line up from tier to tier.
      const uv = shape.getAttribute("uv");
      const spot = shape.getAttribute("position");
      for (let v = 0; v < uv.count; v++) if (shape.getAttribute("normal").getY(v) === 0) uv.setY(v, spot.getY(v) / height);
      const mesh = new Mesh(shape, [wall, deck, deck]);
      mesh.userData.number = stop.number;
      targets.push(mesh);
      group.add(mesh, new LineSegments(new EdgesGeometry(shape), edge));
    }
    const topRadius = radius * (1 - (steps.length - 2) * 0.21);
    const plinth = new CylinderGeometry(radius * 1.32, radius * 1.4, 0.22, 6).translate(0, 0.11, 0);
    group.add(new Mesh(plinth, deck), new LineSegments(new EdgesGeometry(plinth), edge));

    // Equipment on the roof, and an antenna if it's tall enough to need a warning light.
    const kit = new Mesh(roofKit, metal);
    kit.position.y = height;
    kit.scale.setScalar(topRadius * 0.85);
    kit.rotation.y = i * 1.3;
    kit.layers.set(DETAIL);
    group.add(kit);
    if (height > 5) {
      const antenna = makeAntenna(1.5 + random() * 0.6, warning);
      antenna.position.set(-side * topRadius * 0.62, height, -topRadius * 0.35);
      group.add(antenna);
    }

    // A neon ring around the roof. It's brighter once the project is under way.
    const active = stop.done || stop.mission;
    const crown = new Mesh(
      new TorusGeometry(topRadius * 0.8, 0.055, 6, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6),
      new MeshBasicMaterial({ color: color.clone().multiplyScalar(active ? 1.5 : stop.postponed ? 0.4 : 0.8) }),
    );
    crown.position.y = height + 0.08;
    const halo = glow(stop.color, radius * 6, 0);
    halo.position.y = height;
    halo.material.depthTest = false; // or the tower's own walls would cut into it
    group.add(crown, halo);

    // Above the roof: the project's icon, inside a crystal for capstones and a ring for the rest.
    // The selected tower gets a ring with a dash per step, and a line that scans its floors.
    const ring = makeStepRing(stop.steps.length, radius * 1.85, stop.color, colors.signal);
    ring.group.position.set(group.position.x, 0.75, group.position.z);
    ring.set(stop.steps);
    const scan = new Mesh(new TorusGeometry(radius * 1.07, 0.03, 4, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6), new MeshBasicMaterial({ color: colors.text, transparent: true }));
    group.add(scan);
    scene.add(ring.group);

    const sign = new Group();
    const frame = stop.capstone
      ? new LineSegments(new EdgesGeometry(new OctahedronGeometry(1.45)), new LineBasicMaterial({ color }))
      : new Mesh(new TorusGeometry(0.95, 0.025, 4, 6), new MeshBasicMaterial({ color, transparent: true, opacity: 0.6 }));
    const icon = makeSign(stop.icon, stop.color, 1.15, wake);
    icon.userData.number = stop.number;
    targets.push(icon);
    sign.add(icon, frame);
    sign.position.set(group.position.x, 0, group.position.z);
    if (stop.mission) group.add(makeBeacon(stop.color));

    // A short line joins the tower to the road.
    const join = new BufferGeometry().setFromPoints([road[i], new Vector3(group.position.x, 0.06, group.position.z)]);
    scene.add(group, sign, new Line(join, new LineBasicMaterial({ color: colors.line })));

    const label = document.createElement("span");
    const number = document.createElement("b");
    number.textContent = String(stop.number);
    label.append(number, ` ${stop.title}`);
    labels.append(label);
    const lift = stop.capstone ? 1.9 : 1.35; // from the roof to the middle of the sign
    return { group, height, ring, scan, wall, deck, halo, sign, frame, lift, label, labelWidth: 0, focus: 0, top: height + lift * 2 };
  });

  // ---- Beams: from the selected tower to each one that builds on it ----
  const beams = stops.flatMap((from, a) => {
    const count = stops.filter((to) => to.after.includes(from.id)).length;
    return stops.flatMap((to, b) => {
      if (b <= a || !to.after.includes(from.id)) return [];
      const start = towers[a].group.position.clone().setY(towers[a].height + 0.2);
      const finish = towers[b].group.position.clone().setY(towers[b].height + 0.2);
      const middle = start.clone().lerp(finish, 0.5).setY(Math.max(start.y, finish.y) + 1.5 + Math.min(9, start.distanceTo(finish) * 0.16));
      const material = makeBeam(colors.signal, 1 / Math.sqrt(count));
      const mesh = new Mesh(new TubeGeometry(new QuadraticBezierCurve3(start, middle, finish), 64, 0.055, 6), material);
      mesh.visible = false;
      scene.add(mesh);
      return [{ from: a, mesh, material }];
    });
  });

  // ---- Phase gates: the road passes through one before each new phase ----
  const gates: { at: number; material: MeshBasicMaterial; group: Group }[] = [];
  stops.forEach((stop, i) => {
    if (i === 0 || stops[i - 1].phase === stop.phase) return;
    const material = new MeshBasicMaterial({ color: colors.text, transparent: true });
    const group = new Group();
    for (const [size, thick] of [[10, 0.08], [10.7, 0.03], [9.2, 0.03]]) group.add(new Mesh(new TorusGeometry(size, thick, 6, 6), material));
    group.position.copy(along(i - 0.5)).setY(5);
    group.rotation.z = Math.PI / 6;
    gates.push({ at: i - 0.5, material, group });
    scene.add(group);
  });

  // ---- Surroundings ----
  // Each phase has a landmark to the left of the road, far enough in to be in view
  // when the phase begins, and its own color on the horizon.
  const moods: Record<SceneName, string> = { radar: colors.signal, cloud: colors.sky, shield: "#4f7dff", mind: colors.violet, hive: colors.signal };
  const landmarks = [...new Set(stops.map((stop) => stop.phase))].map((phase) => {
    const first = stops.findIndex((stop) => stop.phase === phase);
    const last = stops.findLastIndex((stop) => stop.phase === phase);
    const name = stops[first].scene;
    const landmark = makeLandmark(name, { color: moods[name], text: colors.text, surface: colors.surface });
    landmark.group.position.copy(along(Math.min(first + 2.6, last + 0.1))).setY(0);
    landmark.group.position.x = Math.max(landmark.group.position.x, road[first].x) - 14.5;
    scene.add(landmark.group);
    return { ...landmark, last, mood: new Color(moods[name]) };
  });
  const lights = [-34, 30, -44, 38, -30].map((x, i) => {
    const light = makeBeacon(colors.text, 0.16, 2.6);
    light.position.set(x, 4, (end * (i + 0.6)) / 5 - 20);
    scene.add(light);
    return light;
  });
  const rain = makeRain(quality === 2 ? 900 : 350, colors.sky);
  rain.visible = !still;
  rain.layers.set(DETAIL);
  scene.add(rain);
  const { suburbs, peaks } = makeSuburbs(end, road, colors.surface, [colors.sky, colors.text, colors.text], landmarks.map((landmark) => landmark.group.position));
  const warnings = makeWarnings(peaks, glowTexture);
  scene.add(suburbs, warnings);
  const plain = makeGround(end, colors.sky, false);
  const mirror = quality === 2 ? makeGround(end, colors.sky, true) : undefined;
  plain.visible = !mirror;
  scene.add(plain);
  if (mirror) scene.add(mirror);

  // Each lane moves at one speed, so cars keep their distance. They drive on the right.
  const cars = Array.from({ length: 36 }, (_, i) => ({ at: Math.floor(i / 2) * (14 / 18) + random() * 0.4, way: i % 2 ? 1 : -1 }));
  const traffic = makeCars(cars.length, glowTexture);
  const planes = Array.from({ length: 34 }, () => ({ x: random() * 120, y: 7 + random() * 13, z: random() * 90, speed: 5 + random() * 9, way: random() < 0.5 ? -1 : 1 }));
  const planeMesh = makeTraffic(planes.length, [colors.text, colors.sky, colors.signal], 1.1);
  scene.add(traffic.group, planeMesh);

  // ---- Neon glow ----
  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.5, 0.55, 0.45);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- Movement ----
  let target = 0;
  let at = 0;
  let focused = 0;
  let lockedAt = 0; // when the current stop was selected
  let clock = 0;
  let last = 0;
  let frame = 0;
  let onScreen = true;
  let started = false;
  let width = 1;
  let height = 1;
  let left = 0; // the open part of the picture, between the panel and the list
  let right = 1;
  let slow = 0;
  let storm = 9; // when the next lightning comes
  let flashedAt = -9;
  const tilt = new Vector2();
  const tiltTo = new Vector2();
  const turn = new Vector2(); // how far the viewer has dragged the camera around
  const turnTo = new Vector2();
  const offset = new Vector3();
  const up = new Vector3(0, 1, 0);
  const look = new Vector3();
  const spot = new Vector3();
  const ahead = new Vector3();
  const mover = new Object3D();

  /** The point the camera follows: between the road and the nearest tower, so it sways gently. */
  const focusAt = (stop: number, out: Vector3) => {
    const low = Math.floor(stop);
    const high = Math.min(low + 1, stops.length - 1);
    const mix = smooth(stop - low);
    out.copy(towers[low].group.position).lerp(towers[high].group.position, mix);
    out.y = towers[low].height + (towers[high].height - towers[low].height) * mix;
    out.x += (along(stop, spot).x - out.x) * 0.35;
    return out;
  };

  function render(now: number) {
    frame = 0;
    const real = (now - last) / 1000 || 0;
    const delta = Math.min(0.05, real);
    last = now;
    clock += delta;
    watchSpeed(real);
    const ease = still ? 1 : 1 - Math.exp(-delta * 4.5);
    at += (target - at) * ease;
    if (Math.abs(target - at) < 0.001) at = target;
    tilt.lerp(tiltTo, ease);
    turn.lerp(turnTo, ease);
    mood.lerp(landmarks[stops[focused].phase].mood, ease * 0.5);

    const arrive = still ? 1 : easeOut(clock / INTRO);
    focusAt(at, look);
    const tall = look.y;
    const back = height < 420 ? 1.2 : 1; // a short window needs more distance to fit a tower
    camera.position.set(
      look.x * 0.6 - 3 + tilt.x * 2.2 + (1 - arrive) * 16,
      7 + tall * 0.66 + tilt.y * 1.2 + (1 - arrive) * 32,
      look.z + (17.5 + tall * 0.9) * back + (1 - arrive) * 26,
    );
    look.set(look.x, tall * 0.55 + 1.2, look.z - 4);
    offset.copy(camera.position).sub(look).applyAxisAngle(up, turn.x);
    camera.position.copy(look).add(offset);
    camera.position.y = Math.max(2, camera.position.y + turn.y * 12);
    camera.lookAt(look);
    // Lean into fast moves, like a drone.
    if (!still) camera.rotateZ(Math.max(-0.07, Math.min(0.07, (at - target) * 0.05)));
    sky.position.set(camera.position.x, 0, camera.position.z);

    lit.geometry.setDrawRange(0, Math.floor(clamp(at / lastStop) * TUBE.steps) * TUBE.sides * 6);
    along(at, packet.position);
    beyond(at + 0.08, ahead);
    packet.lookAt(ahead);
    packet.position.y = 1.7 + (still ? 0 : Math.sin(clock * 2.1) * 0.1);
    if (!still) {
      // Nose down when it speeds up.
      packet.rotateX(Math.max(-0.4, Math.min(0.4, (target - at) * 0.35)));
      packet.rotateZ(Math.sin(clock * 1.3) * 0.06);
      drone.spin(clock);
    }
    for (const { group, last, update } of landmarks) {
      // Landmarks sink after their phase's last stop, so they never fill the view.
      const gone = smooth((at - last - 0.1) / 0.75);
      group.visible = gone < 1;
      group.scale.setScalar(Math.max(0.001, 1 - gone));
      if (group.visible) update(still ? 0 : clock);
    }
    lights.forEach((light, i) => light.rotation.set(Math.sin(clock * 0.23 + i * 2) * 0.35, 0, Math.sin(clock * 0.31 + i) * 0.5));
    rain.material.uniforms.time.value = clouds.material.uniforms.time.value = clock;
    if (mirror) (mirror.material as ShaderMaterial).uniforms.time.value = still ? 0 : clock;
    warning.opacity = warnings.material.opacity = still ? 0.8 : 0.12 + 0.88 * smooth(Math.sin(clock * 2.4) * 1.6);
    // Lightning, far off inside the clouds: one soft glow at a time, never a strobe.
    if (!still && clock > storm) {
      storm = clock + 14 + Math.random() * 16;
      flashedAt = clock;
      clouds.material.uniforms.where.value.set(Math.random() * 1.6 - 1.1, 0.22, -1);
      onThunder();
    }
    const age = clock - flashedAt;
    const flash = age < 1.6 ? smooth(age / 0.18) * Math.exp(-age * 2.8) : 0;
    clouds.material.uniforms.flash.value = flash;
    ambient.intensity = 0.8 + flash * 0.5;

    // Gates fade once passed, before they swing close to the camera.
    for (const gate of gates) {
      gate.material.opacity = 0.6 * (1 - clamp((at - gate.at - 0.2) / 0.6));
      gate.group.visible = gate.material.opacity > 0;
    }

    towers.forEach((tower, i) => {
      // During the intro, towers rise out of the ground one after another.
      const risen = still ? 1 : easeOut((clock - 0.25 - Math.abs(i - at) * 0.09) / 1.1);
      // Once passed, they sink again, so a tall one never blocks the camera.
      const passed = smooth((at - i - 0.1) / 0.75);
      const scale = Math.max(0.001, risen * (1 - passed * 0.95));
      tower.group.scale.y = scale;
      tower.focus += (Number(i === focused) - tower.focus) * ease;
      const active = stops[i].mission || stops[i].done;
      const pulse = !active ? 0 : stops[i].mission && !still ? 0.26 + Math.sin(clock * 2.6) * 0.1 : 0.26;
      tower.wall.emissiveIntensity = 0.7 + tower.focus * 0.75;
      tower.deck.emissiveIntensity = 0.05 + tower.focus * 0.3;
      tower.halo.material.opacity = Math.max(pulse, tower.focus * 0.32) * (1 - passed);
      const selected = tower.focus * (1 - passed);
      tower.ring.group.visible = tower.scan.visible = selected > 0.05;
      tower.ring.group.scale.set(0.6 + selected * 0.4, 1, 0.6 + selected * 0.4);
      tower.ring.group.rotation.y = clock * 0.18;
      tower.scan.position.y = tower.height * (0.5 - Math.cos(clock * 0.9) * 0.48);
      tower.scan.material.opacity = selected * 0.7;
      tower.sign.visible = risen > 0.9 && passed < 0.4;
      tower.sign.position.y = tower.height * scale + tower.lift + (still ? 0 : Math.sin(clock * 1.4 + i) * 0.12);
      tower.sign.scale.setScalar(1 + tower.focus * 0.25);
      if (!still) tower.frame.rotation.y = clock * 0.7 + i;
    });

    for (const { from, mesh, material } of beams) {
      const reveal = still ? 1 : easeOut((clock - lockedAt - 0.45) / 1.2);
      mesh.visible = from === focused && reveal > 0 && Math.abs(at - focused) < 0.6;
      material.uniforms.reveal.value = reveal;
      material.uniforms.time.value = clock;
    }

    moveTraffic();
    composer.render(delta);
    placeLabels();
    if (!still || at !== target || !turn.equals(turnTo)) wake();
  }

  function moveTraffic() {
    // Both kinds loop through a stretch of the city around the camera.
    cars.forEach((car, i) => {
      const place = at - 2 + ((((car.at + car.way * 0.2 * clock - at) % 14) + 14) % 14);
      beyond(place, mover.position);
      beyond(place + car.way * 0.05, ahead);
      mover.lookAt(ahead);
      mover.translateX(-LANE); // its own right, since it faces +z
      mover.position.y = 0.035;
      mover.updateMatrix();
      traffic.place(i, mover.matrix);
    });
    traffic.moved();
    planes.forEach((plane, i) => {
      const x = ((((plane.x + plane.way * plane.speed * clock) % 120) + 120) % 120) - 60;
      const depth = ((((plane.z + camera.position.z) % 90) + 90) % 90) + 22;
      mover.position.set(x, plane.y, camera.position.z - depth);
      mover.rotation.set(0, Math.PI / 2, 0);
      mover.updateMatrix();
      planeMesh.setMatrixAt(i, mover.matrix);
    });
    planeMesh.instanceMatrix.needsUpdate = true;
  }

  // If frames keep coming late, give up the costly effects one at a time.
  function watchSpeed(seconds: number) {
    if (still || clock < INTRO || seconds > 0.25) return;
    slow = Math.max(0, slow + (seconds > 0.027 ? 1 : -1));
    if (slow < 45) return;
    slow = 0;
    if (mirror?.visible) {
      mirror.visible = false;
      plain.visible = true;
    } else if (renderer.getPixelRatio() > 1) {
      renderer.setPixelRatio(1);
      composer.setPixelRatio(1);
    } else bloom.enabled = false;
  }

  // Names the selected tower and the next few, skipping any that would overlap.
  function placeLabels() {
    const placed: { x: number; y: number; w: number }[] = [];
    const shown = new Set<number>();
    for (const i of [focused, focused + 1, focused + 2, focused + 3]) {
      const tower = towers[i];
      if (!tower) continue;
      spot.copy(tower.group.position).setY(tower.top * tower.group.scale.y).project(camera);
      let x = ((spot.x + 1) / 2) * width;
      let y = ((1 - spot.y) / 2) * height;
      const w = (tower.labelWidth ||= tower.label.offsetWidth);
      if (i === focused) {
        // The selected name always stays in view.
        y = Math.max(y, 40);
        x = Math.max(w / 2 + 5, Math.min(right - w / 2 - 5, x));
      }
      const fits = spot.z < 1 && x - w / 2 > 4 && x + w / 2 < right - 4 && y > 34 && y < height;
      if (!fits || placed.some((other) => Math.abs(other.x - x) < (other.w + w) / 2 + 8 && Math.abs(other.y - y) < 34)) continue;
      placed.push({ x, y, w });
      shown.add(i);
      tower.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
    towers.forEach(({ label }, i) => {
      label.classList.toggle("shown", shown.has(i));
      label.classList.toggle("on", i === focused);
    });
  }

  function wake() {
    if (!frame && onScreen && started && !document.hidden) frame = requestAnimationFrame(render);
  }

  // ---- Pointer ----
  const events = new AbortController();
  const raycaster = new Raycaster();
  const towerUnder = (event: MouseEvent): number | undefined => {
    const box = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2),
      camera,
    );
    return raycaster.intersectObjects(targets, false).find(({ object }) => object.parent?.visible)?.object.userData.number as number | undefined;
  };
  // Drag to look around. The camera eases back when you let go.
  let grab: { x: number; y: number } | undefined;
  let dragged = false;
  canvas.addEventListener("pointerdown", (event) => {
    grab = { x: event.clientX, y: event.clientY };
    dragged = false;
  }, { signal: events.signal });
  addEventListener("pointermove", (event) => {
    if (!grab) return;
    const x = event.clientX - grab.x;
    const y = event.clientY - grab.y;
    dragged ||= Math.hypot(x, y) > 6;
    if (!dragged) return;
    turnTo.set(Math.max(-1.2, Math.min(1.2, -x * 0.005)), Math.max(-0.6, Math.min(1.2, y * 0.004)));
    wake();
  }, { signal: events.signal, passive: true });
  for (const type of ["pointerup", "pointercancel"] as const) {
    addEventListener(type, () => {
      grab = undefined;
      turnTo.set(0, 0);
      wake();
    }, { signal: events.signal });
  }
  canvas.addEventListener("click", (event) => {
    if (dragged) return;
    const number = towerUnder(event);
    if (number) onPick(number);
  }, { signal: events.signal });
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    if (!still) tiltTo.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
    if (event.target === canvas) canvas.style.cursor = grab ? "grabbing" : towerUnder(event) ? "pointer" : "grab";
  }, { signal: events.signal, passive: true });
  document.addEventListener("visibilitychange", wake, { signal: events.signal });

  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    wake();
  });
  seen.observe(stage);

  return {
    /** `position` can sit between two stops: 1.5 is halfway from the first to the second. */
    moveTo(position: number, selected: number) {
      target = position - 1;
      if (focused !== selected - 1) lockedAt = clock;
      focused = selected - 1;
      if (!started) {
        at = target;
        lockedAt = still ? 0 : INTRO - 0.6; // hold the first beams until the camera lands
      }
      started = true;
      wake();
    },
    /** Colors in the finished steps on a tower's ring. */
    setSteps(number: number, steps: boolean[]) {
      towers[number - 1].ring.set(steps);
      wake();
    },
    /** Pixels from the left edge: where the control panel ends and where the list starts. */
    resize(panelEnd: number, listStart: number) {
      width = stage.clientWidth;
      height = stage.clientHeight;
      if (!width || !height) return;
      left = panelEnd;
      right = Math.min(width, listStart);
      const ratio = Math.min(devicePixelRatio, 1.5);
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height);
      composer.setPixelRatio(ratio);
      composer.setSize(width, height);
      camera.aspect = width / height;
      // Slide the picture, so the selected tower sits in the open part.
      camera.setViewOffset(width, height, width / 2 - (right + left * 0.6) / 2, 0, width, height);
      wake();
    },
    destroy() {
      events.abort();
      seen.disconnect();
      cancelAnimationFrame(frame);
      started = false;
      scene.traverse((object) => {
        const { geometry, material } = object as Partial<Mesh>;
        geometry?.dispose();
        for (const one of [material].flat() as (Material & { map?: Texture; emissiveMap?: Texture })[]) {
          one?.map?.dispose();
          one?.emissiveMap?.dispose();
          one?.dispose();
        }
      });
      mirror?.dispose?.();
      surroundings.dispose();
      bloom.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labels.remove();
    },
  };
}
