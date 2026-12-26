// The world behind every page: each project is a tower of plates on a dark, polished floor,
// one plate per step and as tall as its hours, with one beam of light on the project that
// matters. Pages choose a shot and the camera flies there. See src/components/PlanWorld.astro.
import {
  BoxGeometry,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  QuadraticBezierCurve3,
  Raycaster,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SpotLight,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export interface WorldStop {
  id: string;
  slug: string;
  number: number; // its stop on the roadmap, 0 for projects shipped before it
  title: string;
  phase: number;
  phaseTitle: string;
  steps: boolean[]; // which steps are done. A project shipped without steps has one for each highlight
  names: string[]; // what each step says
  hours: number;
  after: string[]; // ids of the stops it builds on
  capstone: boolean;
  mission: boolean;
  postponed: boolean;
}

/** What the camera looks at. A path position can sit between two stops: 1.5 is halfway from the first to the second. */
export type Shot =
  | { kind: "build"; id: string } // one tower alone, with the steps still to do floating above it
  | { kind: "all"; high?: boolean } // high: sits in the upper half, above a list
  | { kind: "phase"; phase: number; high?: boolean }
  | { kind: "path"; position: number; number: number; listStart: number };

interface Options {
  stops: WorldStop[];
  colors: { background: string; text: string; done: string; active: string };
  still: boolean; // the viewer asked for less motion
  sharp: boolean; // finer shadows and dust, for bigger screens
  onPick: (stop: WorldStop, plate: number) => void;
  onHover: (stop?: WorldStop) => void;
}

const STEP = 8.5; // distance between stops
const PHASE_STEP = 15; // and across a new phase, which leaves room for its name
const SIDE = 2.7; // from the path to the middle of a tower
const GAP = 0.07; // between plates when a tower is closed
const OPEN = 0.17; // and how much more when it's selected
const INTRO = 2.2; // seconds
const SLIDE = new Vector3(-0.95, 0, 0.5); // how far the next step stands out of its tower
const TWIST = 0.085; // each floating plate is turned a little more than the one below

// From a tower to the camera
const HIGH = new Vector3(-0.4, 0.6, 1).normalize(); // the roadmap, looking down the path
const LOW = new Vector3(-0.62, 0.25, 1).normalize(); // a portrait of one tower
const CRANE = new Vector3(0.74, 0.5, 1).normalize(); // over the whole plan, which runs away to the right

const STONE = new Color("#3b434d");
const QUIET = new Color("#22272e"); // postponed projects
const PAPER = new Color("#eef2f6"); // the selected tower

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));
const easeOut = (value: number) => 1 - (1 - clamp(value)) ** 3;

/** Everything the camera and light need for one shot. Two poses can be mixed. */
interface Pose {
  look: Vector3;
  from: Vector3;
  light: Vector3; // the foot of the beam
  x: number; // where the subject sits on the screen, from 0 to 1
  y: number;
  near: number; // where the haze starts and ends
  far: number;
  wide: number; // 1 when the whole plan needs light
}
const newPose = (): Pose => ({ look: new Vector3(), from: new Vector3(), light: new Vector3(), x: 0.5, y: 0.5, near: 30, far: 90, wide: 0 });

function mixPose(out: Pose, a: Pose, b: Pose, t: number): void {
  out.look.lerpVectors(a.look, b.look, t);
  out.from.lerpVectors(a.from, b.from, t);
  out.light.lerpVectors(a.light, b.light, t);
  for (const key of ["x", "y", "near", "far", "wide"] as const) out[key] = a[key] + (b[key] - a[key]) * t;
}

export function createWorld(stage: HTMLElement, { stops, colors, still, sharp, onPick, onHover }: Options) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  const canvas = renderer.domElement;
  const labels = document.createElement("div");
  labels.className = "labels";
  const ticks = Array.from({ length: Math.max(...stops.map((stop) => stop.steps.length)) }, (_, i) => {
    const tick = document.createElement("span");
    tick.className = "tick";
    const number = document.createElement("b");
    number.textContent = String(i + 1).padStart(2, "0");
    const name = document.createElement("em");
    tick.append(document.createElement("i"), number, name);
    return { tick, name };
  });
  labels.append(...ticks.map(({ tick }) => tick));
  stage.prepend(canvas, labels);

  const scene = new Scene();
  scene.background = new Color(colors.background);
  const fog = new Fog(colors.background, 30, 90);
  scene.fog = fog;
  const camera = new PerspectiveCamera(22, 1, 1, 700);

  // ---- Light: one beam, a cold edge from behind, and almost nothing else ----
  const generator = new PMREMGenerator(renderer);
  const studio = generator.fromScene(new RoomEnvironment(), 0.04);
  generator.dispose();
  scene.environment = studio.texture;
  scene.environmentIntensity = 0.2;
  const rim = new DirectionalLight("#c4d2e4", 1);
  rim.position.set(-12, 7, -16);
  const sky = new HemisphereLight("#e3e8ef", "#06080c", 0.12);
  const lamp = new SpotLight("#fff3e2", 5, 0, 0.34, 1, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(sharp ? 2048 : 1024);
  lamp.shadow.radius = 4;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.03;
  lamp.shadow.camera.near = 6;
  lamp.shadow.camera.far = 70;
  const moon = new DirectionalLight("#e9eef6", 0); // shows the whole plan in the wide shots
  scene.add(rim, sky, moon, lamp, lamp.target);

  // The beam itself, as haze that's brightest near the lamp and soft at its edges.
  const BEAM = 30;
  const beam = new Mesh(
    new CylinderGeometry(0.5, 7.5, BEAM, 64, 1, true).translate(0, -BEAM / 2, 0),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { strength: { value: 0 }, tone: { value: new Color("#ffe9cf") } },
      vertexShader: `
        varying vec3 vNormal2; varying vec3 vView; varying float vDown;
        void main() {
          vec4 at = modelViewMatrix * vec4(position, 1.0);
          vNormal2 = normalize(normalMatrix * normal); vView = normalize(-at.xyz); vDown = uv.y;
          gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: `
        uniform float strength; uniform vec3 tone;
        varying vec3 vNormal2; varying vec3 vView; varying float vDown;
        void main() {
          float edge = pow(abs(dot(normalize(vNormal2), normalize(vView))), 2.4);
          float fall = smoothstep(0.0, 0.35, vDown) * smoothstep(1.0, 0.8, vDown) * (0.25 + 0.75 * vDown);
          gl_FragColor = vec4(tone, edge * fall * strength);
        }`,
    }),
  );
  beam.renderOrder = 5;
  scene.add(beam);

  // Dust in the beam
  const specks = sharp && !still ? 130 : 0;
  const dust = new Points(
    new BufferGeometry().setAttribute("position", new BufferAttribute(Float32Array.from({ length: specks * 3 }, (_, i) => (i % 3 === 1 ? Math.random() * 16 : (Math.random() - 0.5) * 13)), 3)),
    new PointsMaterial({ color: "#ffe9cf", size: 0.05, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  dust.visible = specks > 0;
  dust.frustumCulled = false;
  scene.add(dust);

  // ---- Where everything stands ----
  const first = stops.findIndex((stop) => stop.number === 1);
  let z = 0;
  const places = stops.map((stop, i) => {
    if (i > 0) z -= stops[i - 1].phase === stop.phase ? STEP : PHASE_STEP;
    return new Vector3(i % 2 ? SIDE : -SIDE, 0, z);
  });
  const shift = places[first].z;
  for (const place of places) place.z -= shift;
  const end = places.at(-1)!.z;

  // Polished, so a faint copy of each tower shows below it.
  const floor = new Mesh(
    new PlaneGeometry(900, -end + 900).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: "#0c0f13", roughness: 0.75, transparent: true, opacity: 0.9, dithering: true }),
  );
  floor.position.z = end / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---- Towers ----
  const hits: Mesh[] = [];
  const holder = new Object3D();
  const color = new Color();
  const done = new Color(colors.done);
  const active = new Color(colors.active);
  const towers = stops.map((stop, i) => {
    const count = Math.max(1, stop.steps.length);
    const height = stop.hours ? 1.6 + stop.hours * 0.27 : 3.4; // 0 hours means they weren't recorded
    const pitch = height / count;
    const wide = stop.capstone ? 3.3 : 2.5;
    const geometry = new RoundedBoxGeometry(wide, pitch - GAP, wide, 3, 0.05);
    const material = new MeshStandardMaterial({ roughness: 0.42, metalness: 0.08, dithering: true });
    const plates = new InstancedMesh(geometry, material, count);
    plates.castShadow = plates.receiveShadow = true;
    plates.frustumCulled = false;
    const mirrored = new InstancedMesh(geometry, material, count);
    mirrored.instanceMatrix = plates.instanceMatrix;
    mirrored.scale.y = -1;
    mirrored.frustumCulled = false;
    const group = new Group();
    group.position.copy(places[i]);
    // An invisible box, so the gaps between plates can be clicked too.
    const hit = new Mesh(new BoxGeometry(wide, height, wide).translate(0, height / 2, 0), new MeshBasicMaterial({ visible: false }));
    hit.userData.index = i;
    hits.push(hit);
    group.add(plates, mirrored, hit);
    scene.add(group);

    const label = document.createElement("span");
    const number = document.createElement("b");
    number.textContent = stop.number ? String(stop.number) : stop.id;
    label.append(number, ` ${stop.title}`);
    labels.append(label);
    return { group, plates, mirrored, height, pitch, count, label, labelWidth: 0, focus: 0, light: 0, drawn: -1, up: still ? 1 : 0, top: height,
      air: Math.min(0.62, 6.5 / count), // between floating plates
      burst: 0, // 1 while its plates float
      landed: stop.steps.map(() => 0), next: stop.steps.map(() => 0), over: stop.steps.map(() => 0), // for each plate, from 0 to 1
    };
  });

  /** Opens a tower like a stack of paper being fanned, and moves its color from stone to paper. */
  function shape(i: number) {
    const tower = towers[i];
    const state = tower.focus + tower.light * 3;
    if (!tower.burst && Math.abs(tower.drawn - state) < 0.0005) return;
    tower.drawn = state;
    const stop = stops[i];
    const nextStep = stop.steps.indexOf(false);
    let y = tower.pitch / 2;
    for (let plate = 0; plate < tower.count; plate++) {
      const float = smooth(tower.burst * 1.6 - (plate / tower.count) * 0.6);
      const loose = float * (1 - (tower.landed[plate] ?? 1));
      if (plate) y += tower.pitch + OPEN * smooth(tower.focus * 1.7 - (plate / tower.count) * 0.7) * (1 - float * 0.8);
      y += tower.air * loose;
      const out = float * ((tower.next[plate] ?? 0) + (tower.over[plate] ?? 0) * 0.35);
      const drop = still ? 0 : (1 - easeOut((clock - 0.2 - plate * 0.07) / 1.5)) * 7 * float;
      const drift = still ? 0 : loose;
      holder.position.set(SLIDE.x * out, y + drop + Math.sin(clock * 0.7 + plate * 0.55) * 0.035 * drift, SLIDE.z * out);
      holder.rotation.y = loose * TWIST * Math.max(0, plate - nextStep) + Math.sin(clock * 0.28 + plate * 0.3) * 0.05 * drift;
      holder.updateMatrix();
      tower.plates.setMatrixAt(plate, holder.matrix);
      // Color is only for facts: a finished step, or the project you're working on now.
      if (stop.steps[plate]) color.copy(done);
      else if (stop.mission && plate === nextStep) color.copy(active);
      else {
        color.copy(stop.postponed ? QUIET : STONE).lerp(PAPER, Math.max(tower.focus, tower.light * 0.55) * (stop.postponed ? 0.45 : 1));
        // The further off a step is, the more it sinks into the dark.
        color.lerp(STONE, loose * 0.6 * ((plate - nextStep) / tower.count) * (1 - (tower.over[plate] ?? 0)));
      }
      tower.plates.setColorAt(plate, color);
    }
    tower.top = y + tower.pitch / 2;
    tower.mirrored.instanceColor = tower.plates.instanceColor;
    tower.plates.instanceMatrix.needsUpdate = true;
    tower.plates.instanceColor!.needsUpdate = true;
  }

  // ---- The path, and the name of each phase set into the floor ----
  const ground = new Group();
  scene.add(ground);
  const starts = stops.flatMap((stop, i) => (i === 0 || stops[i - 1].phase !== stop.phase ? [i] : []));
  const strip = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5);
  const paths = starts.map((first, p) => {
    const from = places[first].z + 3.4;
    const last = (starts[p + 1] ?? stops.length) - 1;
    const length = from - places[last].z + (last === stops.length - 1 ? 0 : 3.4);
    const make = (tone: string, width: number, y: number) => {
      const mesh = new Mesh(strip, new MeshBasicMaterial({ color: tone }));
      mesh.position.set(0, y, from);
      mesh.scale.set(width, 1, length);
      ground.add(mesh);
      return mesh;
    };
    make("#26303b", 0.06, 0.01);
    return { from, length, walked: make(colors.text, 0.075, 0.02) };
  });
  const dot = new CircleGeometry(0.13, 24).rotateX(-Math.PI / 2);
  stops.forEach((stop, i) => {
    const material = new MeshBasicMaterial({ color: "#394552" });
    const mark = new Mesh(dot, material);
    mark.position.set(0, 0.03, places[i].z);
    const arm = new Mesh(strip, material);
    arm.rotation.y = i % 2 ? -Math.PI / 2 : Math.PI / 2;
    arm.position.set(0, 0.01, places[i].z);
    arm.scale.set(0.06, 1, SIDE - (stop.capstone ? 1.65 : 1.25));
    ground.add(mark, arm);
  });
  const fonts = document.fonts.load('600 100px "Space Grotesk Variable"');
  starts.forEach((first) => {
    const drawing = document.createElement("canvas");
    drawing.width = 2048;
    drawing.height = 256;
    const texture = new CanvasTexture(drawing);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const name = new Mesh(
      new PlaneGeometry(13.6, 1.7).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({ color: "#aab6c4", map: texture, transparent: true, roughness: 1 }),
    );
    name.position.set(0, 0.02, places[first].z + (first ? PHASE_STEP / 2 : 5.4));
    name.receiveShadow = true;
    ground.add(name);
    const write = () => {
      const context = drawing.getContext("2d")!;
      context.fillStyle = "#fff";
      context.font = '600 116px "Space Grotesk Variable", sans-serif';
      context.letterSpacing = "-3px";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(stops[first].phaseTitle, 1024, 128);
      texture.needsUpdate = true;
      wake();
    };
    void fonts.then(write, write);
  });

  // ---- Lines from the selected tower to each one that builds on it ----
  const links = stops.flatMap((from, a) =>
    stops.flatMap((to, b) => {
      if (b <= a || !to.after.includes(from.id)) return [];
      const start = places[a].clone().setY(towers[a].height + (towers[a].count - 1) * OPEN);
      const finish = places[b].clone().setY(towers[b].height);
      const middle = start.clone().lerp(finish, 0.5).setY(Math.max(start.y, finish.y) + 1 + Math.min(7, start.distanceTo(finish) * 0.13));
      const line = new Line(
        new BufferGeometry().setFromPoints(new QuadraticBezierCurve3(start, middle, finish).getPoints(72)),
        new LineBasicMaterial({ color: colors.text, transparent: true, opacity: 0.42 }),
      );
      line.visible = false;
      scene.add(line);
      return [{ from: a, line }];
    }),
  );

  const inks = new Set<MeshBasicMaterial>();
  ground.traverse((mesh) => {
    if (mesh instanceof Mesh) inks.add(mesh.material as MeshBasicMaterial);
  });
  for (const ink of inks) ink.transparent = true;

  // ---- Movement ----
  let shot = { kind: "all" } as Shot;
  let started = false;
  let onScreen = true;
  let clock = 0;
  let last = 0;
  let frame = 0;
  let link = 0; // how much of the lines is drawn
  let hovered = -1;
  let plateOver = -1; // the plate being pointed at while they float
  let bare = 0; // 1 when the floor is empty
  let target = 0; // along the path, as an index into the stops
  let at = 0;
  let width = 1;
  let height = 1;
  const goal = newPose();
  const start = newPose();
  const pose = newPose();
  const view = newPose();
  let flight = 1; // from 0 to 1 while the camera travels to a new shot
  let flightTime = 1;
  let arc = 0;
  const tilt = new Vector2();
  const tiltTo = new Vector2();
  const turn = new Vector2(); // how far the viewer has dragged the camera around
  const turnTo = new Vector2();
  const spot = new Vector3();
  const offset = new Vector3();
  const upward = new Vector3(0, 1, 0);

  const missionAt = Math.max(0, stops.findIndex((stop) => stop.mission));
  const indexOf = (id: string) => Math.max(0, stops.findIndex((stop) => stop.id === id));
  const focusOf = () =>
    shot.kind === "build" ? indexOf(shot.id) : shot.kind === "path" ? first + shot.number - 1 : shot.kind === "all" ? missionAt : -1;

  function aim() {
    const framed = width < 900; // in its window on small screens
    if (shot.kind === "build") {
      const i = indexOf(shot.id);
      const tower = towers[i];
      const tall = tower.height + tower.landed.reduce((sum, landed) => sum + (1 - landed) * tower.air, 0);
      const away = 25 + tall * 2.35;
      goal.look.set(places[i].x, tall * 0.5, places[i].z);
      goal.from.copy(LOW).multiplyScalar(away).add(goal.look);
      goal.light.copy(places[i]);
      Object.assign(goal, framed ? { x: 0.5, y: 0.52 } : { x: 0.7, y: 0.52 }, { near: away + 6, far: away + 70, wide: 0 });
    } else if (shot.kind === "path") {
      const low = Math.max(0, Math.floor(at));
      const high = Math.min(low + 1, stops.length - 1);
      const mix = smooth(at - low);
      goal.look.copy(places[low]).lerp(places[high], mix);
      goal.light.copy(goal.look);
      const tall = towers[low].height + (towers[high].height - towers[low].height) * mix;
      goal.look.x *= 0.7;
      goal.look.y = tall * 0.55 + 0.5;
      const away = (35 + tall * 1.7) * (height < 420 ? 0.94 : 1.12);
      goal.from.copy(HIGH).multiplyScalar(away).add(goal.look);
      Object.assign(goal, { x: Math.min(width, shot.listStart) / width / 2, y: 0.5, near: away + 4, far: away + 80, wide: 0 });
    } else {
      const phase = shot.kind === "phase" ? shot.phase : -1;
      const group = places.filter((_, i) => phase < 0 || stops[i].phase === phase);
      const from = group[0].z;
      const to = group.at(-1)!.z;
      const span = from - to;
      const away = phase < 0 ? (framed ? 165 : 205) : 42 + span * 1.05;
      goal.look.set(0, phase < 0 ? 0 : 2, phase < 0 ? from - span * (framed ? 0.22 : 0.3) : (from + to) / 2);
      goal.from.copy(CRANE).multiplyScalar(away).add(goal.look);
      if (phase < 0) goal.light.copy(places[missionAt]);
      else goal.light.copy(goal.look).setY(0);
      Object.assign(goal, { x: framed ? 0.5 : 0.7, y: shot.high ? (phase < 0 ? 0.32 : 0.2) : 0.5 }, { near: away * 1.05, far: away + (phase < 0 ? 460 : 150), wide: 1 });
    }
  }

  function render(now: number) {
    frame = 0;
    // After a rest, the first frame counts as a normal one and not as a long gap.
    const delta = Math.min(0.034, (now - last) / 1000 || 0);
    last = now;
    clock += delta;
    const intro = still ? 1 : easeOut(clock / INTRO);
    const ease = still ? 1 : 1 - Math.exp(-delta * 4.2);
    at += (target - at) * ease;
    tilt.lerp(tiltTo, ease * 0.6);
    turn.lerp(turnTo, ease);

    // Fly to a new shot in a shallow arc. Along the path, just keep up with the scrolling.
    aim();
    flight = still ? 1 : Math.min(1, flight + delta / flightTime);
    const t = flight * flight * flight * (flight * (flight * 6 - 15) + 10);
    mixPose(pose, start, goal, t);
    const lift = Math.sin(Math.PI * t) * arc;

    offset.copy(pose.from).sub(pose.look).applyAxisAngle(upward, turn.x + tilt.x * 0.06 + (still ? 0 : Math.sin(clock * 0.16) * 0.05));
    camera.position.copy(pose.look).add(offset).addScaledVector(offset.normalize(), (1 - intro) * 16);
    camera.position.y = Math.max(1.2, camera.position.y + lift + turn.y * 12 + tilt.y * 0.8);
    camera.lookAt(pose.look);
    camera.setViewOffset(width, height, width * (0.5 - pose.x), height * (0.5 - pose.y), width, height);
    fog.near = pose.near;
    fog.far = pose.far;

    lamp.target.position.copy(pose.light);
    lamp.position.set(pose.light.x + 5, 30, pose.light.z + 7);
    lamp.intensity = 5 * intro;
    beam.position.copy(lamp.position);
    beam.quaternion.setFromUnitVectors(upward, offset.copy(lamp.position).sub(pose.light).normalize());
    (beam.material as ShaderMaterial).uniforms.strength.value = intro * (0.13 + pose.wide * 0.09);
    sky.intensity = 0.12 + pose.wide * 0.25;
    offset.copy(pose.from).sub(pose.look).normalize();
    moon.position.set(offset.x * 6, 14, offset.z * 14); // always from the camera's side
    moon.intensity = (pose.wide * 1.5 + bare * 0.9) * intro;
    dust.position.set(pose.light.x, 0, pose.light.z);
    dust.material.opacity = 0.45 * (1 - pose.wide);
    if (specks) {
      const points = dust.geometry.attributes.position as BufferAttribute;
      for (let i = 0; i < specks; i++) {
        points.setX(i, points.getX(i) + Math.sin(clock * 0.3 + i) * 0.0016);
        points.setY(i, (points.getY(i) + delta * (0.05 + (i % 5) * 0.014)) % 16);
      }
      points.needsUpdate = true;
    }

    const focused = focusOf();
    const building = shot.kind === "build";
    bare += (Number(building) - bare) * ease;
    ground.visible = bare < 0.99;
    for (const ink of inks) ink.opacity = 1 - bare;
    let moving = flight < 1 || (!still && clock < 4) || (bare > 0.002 && bare < 0.99) || intro < 1 || Math.abs(target - at) > 0.0005 || tilt.distanceTo(tiltTo) > 0.001 || turn.distanceTo(turnTo) > 0.001;
    towers.forEach((tower, i) => {
      const open = Number(i === focused);
      const lit = i === hovered || (shot.kind === "phase" && stops[i].phase === shot.phase) ? 1 : shot.kind === "all" ? 0.8 : 0;
      tower.focus += (open - tower.focus) * ease;
      tower.light += (lit - tower.light) * ease * 1.6;
      if (Math.abs(open - tower.focus) < 0.001) tower.focus = open;
      else moving = true;
      if (Math.abs(lit - tower.light) < 0.002) tower.light = lit;
      else moving = true;
      const burst = Number(building && i === focused);
      tower.burst += (burst - tower.burst) * (still || clock < 0.1 ? 1 : ease * 0.8);
      if (Math.abs(burst - tower.burst) < 0.001) tower.burst = burst;
      else moving = true;
      if (tower.burst) {
        const nextStep = stops[i].steps.indexOf(false);
        const settle = (list: number[], plate: number, wanted: number, speed: number) => {
          list[plate] += (wanted - list[plate]) * Math.min(1, ease * speed);
          if (Math.abs(wanted - list[plate]) < 0.002) list[plate] = wanted;
          else moving = true;
        };
        for (let plate = 0; plate < tower.landed.length; plate++) {
          settle(tower.landed, plate, Number(stops[i].steps[plate]), 1);
          settle(tower.next, plate, Number(plate === nextStep), 1);
          settle(tower.over, plate, Number(building && plate === plateOver), 2);
        }
      }
      shape(i);
      // Towers grow out of the floor at the start. The ones between the camera and its subject step aside.
      const wanted = shot.kind === "path" ? 1 - smooth((at - i - 0.12) / 0.8) : building ? Number(i === focused) : 1;
      const ready = still || clock > 0.25 + Math.abs(i - Math.max(0, focused)) * 0.05;
      if (burst && clock < 1) tower.up = 1; // its plates drop in instead
      else if (ready) tower.up += (wanted - tower.up) * (still ? 1 : 1 - Math.exp(-delta * 3.4));
      if (Math.abs(wanted - tower.up) < 0.002) tower.up = wanted;
      else moving = true;
      tower.group.scale.y = Math.max(0.0001, tower.up);
      tower.group.visible = tower.up > 0.004;
    });

    const walkedTo = shot.kind === "path" ? pose.look.z : places[missionAt].z;
    for (const { from, length, walked } of paths) walked.scale.z = Math.max(0.0001, Math.min(length, from - walkedTo));

    const drawLinks = shot.kind === "path" && flight === 1 && Math.abs(at - focused) < 0.3 && towers[focused].focus > 0.6;
    link = drawLinks ? (still ? 1 : Math.min(1, link + delta / 1.1)) : 0;
    if (drawLinks && link < 1) moving = true;
    for (const { from, line } of links) {
      line.visible = from === focused && link > 0;
      line.geometry.setDrawRange(0, Math.ceil(easeOut(link) * 73));
    }

    renderer.render(scene, camera);
    placeLabels(focused);
    placeTicks(focused);
    if (moving || (!still && sharp)) wake(); // on phones, nothing is drawn while the picture is at rest
  }

  // On the roadmap, names the next few towers. Elsewhere, only the one being pointed at.
  function placeLabels(focused: number) {
    const placed: { x: number; y: number; w: number }[] = [];
    const shown = new Set<number>();
    const right = shot.kind === "path" ? Math.min(width, shot.listStart) : width;
    for (const i of shot.kind === "path" ? [focused + 1, focused + 2, focused + 3] : shot.kind === "build" ? [] : [hovered]) {
      const tower = towers[i];
      if (!tower) continue;
      spot.copy(tower.group.position);
      spot.y += tower.top + (shot.kind === "path" ? 1 : 2);
      spot.project(camera);
      const w = (tower.labelWidth ||= tower.label.offsetWidth);
      let x = ((spot.x + 1) / 2) * width;
      const y = ((1 - spot.y) / 2) * height;
      if (shot.kind !== "path") x = Math.max(w / 2 + 12, Math.min(right - w / 2 - 12, x));
      const fits = spot.z < 1 && x - w / 2 > 4 && x + w / 2 < right - 4 && y > 28 && y < height;
      if (!fits || placed.some((other) => Math.abs(other.x - x) < (other.w + w) / 2 + 10 && Math.abs(other.y - y) < 30)) continue;
      placed.push({ x, y, w });
      shown.add(i);
      tower.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
    towers.forEach(({ label }, i) => label.classList.toggle("shown", shown.has(i)));
  }

  // Numbers the floating plates down the right side, like the parts in an exploded drawing.
  const matrix = new Matrix4();
  function placeTicks(focused: number) {
    const tower = shot.kind === "build" && width >= 900 && flight > 0.8 && clock > 1.6 ? towers[focused] : undefined;
    const steps = tower ? stops[focused].steps : [];
    const spots = steps.map((_, plate) => {
      tower!.plates.getMatrixAt(plate, matrix);
      const half = (tower!.plates.geometry.boundingBox ?? (tower!.plates.geometry.computeBoundingBox(), tower!.plates.geometry.boundingBox!)).max.x;
      let x = -Infinity;
      let y = 0;
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        spot.set(a * half, 0, b * half).applyMatrix4(matrix).add(tower!.group.position).project(camera);
        if (spot.x > x) [x, y] = [spot.x, spot.y];
      }
      return { x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height };
    });
    const column = Math.max(...spots.map(({ x }) => x)) + 44;
    const nextStep = steps.indexOf(false);
    let above = -Infinity;
    ticks.forEach(({ tick, name }, plate) => {
      const at = spots[plate];
      // Finished plates sit too close together to number each one.
      const shown = !!at && (plate === nextStep || plate === plateOver || Math.abs(above - at.y) > 17) && !(plate + 1 === nextStep && Math.abs(spots[nextStep].y - at.y) < 17);
      tick.classList.toggle("shown", shown);
      if (!shown) return;
      above = at.y;
      tick.classList.toggle("next", plate === nextStep && stops[focused].mission);
      tick.classList.toggle("done", steps[plate]);
      tick.classList.toggle("over", plate === plateOver);
      const text = stops[focused].names[plate];
      if (name.textContent !== text) name.textContent = text;
      tick.style.transform = `translate(${column.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
      tick.style.setProperty("--reach", `${(column - at.x - 6).toFixed(1)}px`);
    });
  }

  function wake() {
    if (!frame && onScreen && started && !document.hidden) frame = requestAnimationFrame(render);
  }

  // ---- Pointer. The world is behind the page, so only empty parts of the page count. ----
  const raycaster = new Raycaster();
  const isOpen = (event: MouseEvent) =>
    onScreen && (event.target === canvas || !(event.target as Element).closest?.("a, button, input, select, textarea, label, summary, article, dialog, header, h1, h2, h3, p, li, dl, svg, .covers"));
  const towerUnder = (event: MouseEvent): number => {
    const box = canvas.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) return -1;
    raycaster.setFromCamera(new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
    plateOver = -1;
    if (shot.kind === "build") {
      const i = focusOf();
      towers[i].plates.computeBoundingSphere(); // the plates have moved since the last time
      plateOver = raycaster.intersectObject(towers[i].plates, false)[0]?.instanceId ?? -1;
      return plateOver < 0 ? -1 : i;
    }
    return (raycaster.intersectObjects(hits, false).find(({ object }) => object.parent?.visible)?.object.userData.index as number | undefined) ?? -1;
  };
  function hover(i: number) {
    if (i === hovered) return;
    hovered = i;
    onHover(stops[i]);
    wake();
  }
  // Drag to look around. The camera eases back when you let go.
  let grab: { x: number; y: number } | undefined;
  let dragged = false;
  addEventListener("pointerdown", (event) => {
    dragged = false;
    if (isOpen(event) && (event.pointerType === "mouse" || event.target === canvas)) grab = { x: event.clientX, y: event.clientY };
  });
  addEventListener("pointermove", (event) => {
    if (grab) {
      const x = event.clientX - grab.x;
      const y = event.clientY - grab.y;
      if (!dragged && Math.hypot(x, y) > 6) {
        dragged = true;
        document.documentElement.classList.add("grabbing");
      }
      if (dragged) turnTo.set(Math.max(-1.2, Math.min(1.2, -x * 0.005)), Math.max(-0.8, Math.min(1, y * 0.004)));
    }
    if (event.pointerType === "mouse") {
      if (!still) tiltTo.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
      if (!grab) {
        const open = isOpen(event) && flight === 1;
        if (!open) plateOver = -1;
        hover(open ? towerUnder(event) : -1);
      }
    }
    wake();
  }, { passive: true });
  for (const type of ["pointerup", "pointercancel"] as const) {
    addEventListener(type, () => {
      grab = undefined;
      document.documentElement.classList.remove("grabbing");
      turnTo.set(0, 0);
      wake();
    });
  }
  addEventListener("click", (event) => {
    const i = dragged || !isOpen(event) ? -1 : towerUnder(event);
    if (i < 0) return;
    onPick(stops[i], plateOver);
    wake();
  });
  document.addEventListener("visibilitychange", wake);

  return {
    show(next: Shot) {
      const before = shot;
      const same = before.kind === next.kind && next.kind !== "path" && JSON.stringify(before) === JSON.stringify(next);
      if (started && same) return;
      if (next.kind === "path") {
        const position = first + next.position - 1;
        if (before.kind !== "path") at = position;
        else if (before.number !== next.number) link = 0;
        target = position;
      }
      if (!started) {
        shot = next;
        aim();
        flight = 1;
        mixPose(start, goal, goal, 1);
      } else if (before.kind !== "path" || next.kind !== "path") {
        mixPose(view, pose, pose, 1);
        mixPose(start, view, view, 1);
        shot = next;
        aim();
        const far = start.look.distanceTo(goal.look) + start.from.distanceTo(goal.from) * 0.5;
        flight = 0;
        flightTime = Math.min(2.2, 1.1 + far / 110);
        arc = Math.min(16, far * 0.1);
        plateOver = -1;
        hover(-1);
      }
      shot = next;
      started = true;
      wake();
    },
    /** Colors in the plates of finished steps. */
    setSteps(id: string, steps: boolean[]) {
      const i = indexOf(id);
      stops[i].steps = steps;
      towers[i].drawn = -1;
      wake();
    },
    /** Stops drawing while the page covers the world. */
    setVisible(visible: boolean) {
      onScreen = visible;
      if (!visible) hover(-1);
      wake();
    },
    resize() {
      width = stage.clientWidth;
      height = stage.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, sharp ? 1.75 : 2));
      renderer.setSize(width, height);
      camera.aspect = width / height;
      wake();
    },
  };
}

export type World = ReturnType<typeof createWorld>;
