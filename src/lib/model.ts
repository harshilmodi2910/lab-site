// The architect's model on the roadmap page. Each project is a tower of stacked plates:
// one plate per step, and the height is the hours. Loaded only on that page.
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  QuadraticBezierCurve3,
  Raycaster,
  SRGBColorSpace,
  Scene,
  SpotLight,
  type Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export interface ModelStop {
  id: string;
  number: number;
  title: string;
  phase: number;
  phaseTitle: string;
  steps: boolean[]; // which steps are done
  hours: number;
  after: string[]; // ids of the stops it builds on
  capstone: boolean;
  mission: boolean;
  postponed: boolean;
}

interface Options {
  stops: ModelStop[];
  colors: { background: string; text: string; done: string; active: string };
  still: boolean; // the viewer asked for less motion
  sharp: boolean; // finer shadows, for bigger screens
  onPick: (number: number) => void;
}

const STEP = 8.5; // distance between stops
const PHASE_STEP = 15; // and across a new phase, which leaves room for its name
const SIDE = 2.7; // from the path to the middle of a tower
const GAP = 0.07; // between plates when a tower is closed
const OPEN = 0.17; // and how much more when it's selected
const INTRO = 1.8; // seconds
const VIEW = new Vector3(-0.4, 0.6, 1).normalize(); // from a tower to the camera

const STONE = new Color("#3d4753");
const QUIET = new Color("#262d36"); // postponed projects
const PAPER = new Color("#eef2f6"); // the selected tower

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));
const easeOut = (value: number) => 1 - (1 - clamp(value)) ** 3;

export function createModel(stage: HTMLElement, { stops, colors, still, sharp, onPick }: Options) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  const canvas = renderer.domElement;
  const labels = document.createElement("div");
  labels.className = "labels";
  stage.prepend(canvas, labels);

  const scene = new Scene();
  scene.background = new Color(colors.background);
  const fog = new Fog(colors.background, 30, 80);
  scene.fog = fog;
  const camera = new PerspectiveCamera(22, 1, 1, 200);

  // ---- Light: one soft lamp that follows the selected tower, and a faint fill ----
  const generator = new PMREMGenerator(renderer);
  const studio = generator.fromScene(new RoomEnvironment(), 0.04);
  generator.dispose();
  scene.environment = studio.texture;
  scene.environmentIntensity = 0.3;
  scene.add(new HemisphereLight("#dfe8f5", "#0b0f15", 0.25));
  const rim = new DirectionalLight("#a9bfdc", 0.5);
  rim.position.set(-10, 6, -14);
  const lamp = new SpotLight("#fff6ea", 3.3, 0, 0.62, 1, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(sharp ? 2048 : 1024);
  lamp.shadow.radius = 3.5;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.03;
  lamp.shadow.camera.near = 6;
  lamp.shadow.camera.far = 60;
  scene.add(rim, lamp, lamp.target);

  // ---- Where everything stands ----
  let z = 0;
  const places = stops.map((stop, i) => {
    if (i > 0) z -= stops[i - 1].phase === stop.phase ? STEP : PHASE_STEP;
    return new Vector3(i % 2 ? SIDE : -SIDE, 0, z);
  });
  const end = z;

  const floor = new Mesh(
    new PlaneGeometry(260, -end + 260).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: "#1a212b", roughness: 0.92, dithering: true }),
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
    const height = 1.3 + stop.hours * 0.25;
    const pitch = height / count;
    const wide = stop.capstone ? 3.3 : 2.5;
    const plates = new InstancedMesh(
      new RoundedBoxGeometry(wide, pitch - GAP, wide, 3, 0.05),
      new MeshStandardMaterial({ roughness: 0.62, dithering: true }),
      count,
    );
    plates.castShadow = plates.receiveShadow = true;
    plates.frustumCulled = false;
    const group = new Group();
    group.position.copy(places[i]);
    // An invisible box, so the gaps between plates can be clicked too.
    const hit = new Mesh(new BoxGeometry(wide, height, wide).translate(0, height / 2, 0), new MeshBasicMaterial({ visible: false }));
    hit.userData.number = stop.number;
    hits.push(hit);
    group.add(plates, hit);
    scene.add(group);

    const label = document.createElement("span");
    const number = document.createElement("b");
    number.textContent = String(stop.number);
    label.append(number, ` ${stop.title}`);
    labels.append(label);
    return { group, plates, height, pitch, count, label, labelWidth: 0, focus: 0, drawn: -1, top: height };
  });

  /** Opens a tower like a stack of paper being fanned, and moves its color from stone to paper. */
  function shape(i: number) {
    const tower = towers[i];
    if (Math.abs(tower.drawn - tower.focus) < 0.0005) return;
    tower.drawn = tower.focus;
    const stop = stops[i];
    let y = tower.pitch / 2;
    for (let plate = 0; plate < tower.count; plate++) {
      if (plate) y += tower.pitch + OPEN * smooth(tower.focus * 1.7 - (plate / tower.count) * 0.7);
      holder.position.set(0, y, 0);
      holder.updateMatrix();
      tower.plates.setMatrixAt(plate, holder.matrix);
      // Color is only for facts: a finished step, or the project you're working on now.
      if (stop.steps[plate]) color.copy(done);
      else if (stop.mission && plate === tower.count - 1) color.copy(active);
      else color.copy(stop.postponed ? QUIET : STONE).lerp(PAPER, tower.focus * (stop.postponed ? 0.45 : 1));
      tower.plates.setColorAt(plate, color);
    }
    tower.top = y + tower.pitch / 2;
    tower.plates.instanceMatrix.needsUpdate = true;
    tower.plates.instanceColor!.needsUpdate = true;
  }

  // ---- The path, and the name of each phase set into the floor ----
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
      scene.add(mesh);
      return mesh;
    };
    make("#3a4552", 0.06, 0.01);
    return { from, length, walked: make(colors.text, 0.075, 0.02) };
  });
  const dot = new CircleGeometry(0.13, 24).rotateX(-Math.PI / 2);
  stops.forEach((stop, i) => {
    const material = new MeshBasicMaterial({ color: "#56636f" });
    const mark = new Mesh(dot, material);
    mark.position.set(0, 0.03, places[i].z);
    const arm = new Mesh(strip, material);
    arm.rotation.y = i % 2 ? -Math.PI / 2 : Math.PI / 2;
    arm.position.set(0, 0.01, places[i].z);
    arm.scale.set(0.06, 1, SIDE - (stop.capstone ? 1.65 : 1.25));
    scene.add(mark, arm);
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
      new MeshStandardMaterial({ color: "#8f9aa7", map: texture, transparent: true, roughness: 1 }),
    );
    name.position.set(0, 0.02, places[first].z + (first ? PHASE_STEP / 2 : 5.4));
    name.receiveShadow = true;
    scene.add(name);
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

  // ---- Movement ----
  let target = 0;
  let at = 0;
  let focused = 0;
  let clock = 0;
  let last = 0;
  let frame = 0;
  let link = 0; // how much of the lines is drawn
  let onScreen = true;
  let started = false;
  let width = 1;
  let height = 1;
  let right = 1; // where the list starts
  const tilt = new Vector2();
  const tiltTo = new Vector2();
  const turn = new Vector2(); // how far the viewer has dragged the camera around
  const turnTo = new Vector2();
  const look = new Vector3();
  const spot = new Vector3();
  const offset = new Vector3();
  const up = new Vector3(0, 1, 0);

  function render(now: number) {
    frame = 0;
    // After a rest, the first frame counts as a normal one and not as a long gap.
    const delta = Math.min(0.034, (now - last) / 1000 || 0);
    last = now;
    clock += delta;
    const intro = still ? 1 : easeOut(clock / INTRO);
    const ease = still ? 1 : 1 - Math.exp(-delta * 4.2);
    at += (target - at) * ease;
    tilt.lerp(tiltTo, ease);
    turn.lerp(turnTo, ease);

    const low = Math.floor(at);
    const high = Math.min(low + 1, stops.length - 1);
    const mix = smooth(at - low);
    look.copy(places[low]).lerp(places[high], mix);
    const tall = towers[low].height + (towers[high].height - towers[low].height) * mix;
    look.x *= 0.7;
    look.y = tall * 0.55 + 0.5;

    lamp.position.set(look.x + 9, 22, look.z + 4);
    lamp.target.position.set(look.x, 0, look.z - 4);

    const short = height < 420 ? 0.94 : 1.12;
    const away = (35 + tall * 1.7) * short + (1 - intro) * 9;
    offset.copy(VIEW).multiplyScalar(away).applyAxisAngle(up, turn.x + tilt.x * 0.05);
    camera.position.copy(look).add(offset);
    camera.position.y = Math.max(1.5, camera.position.y + turn.y * 12 + tilt.y * 0.8);
    camera.lookAt(look);
    fog.near = away + 4;
    fog.far = away + 62;

    let moving = Math.abs(target - at) > 0.0005 || intro < 1 || tilt.distanceTo(tiltTo) > 0.001 || turn.distanceTo(turnTo) > 0.001;
    towers.forEach((tower, i) => {
      const goal = Number(i === focused);
      tower.focus += (goal - tower.focus) * ease;
      if (Math.abs(goal - tower.focus) < 0.001) tower.focus = goal;
      else moving = true;
      shape(i);
      // Towers rise out of the floor at the start, and go back into it once passed.
      const risen = still ? 1 : easeOut((clock - Math.abs(i - at) * 0.07) / 1.2);
      const passed = smooth((at - i - 0.12) / 0.8);
      const down = Math.max(1 - risen, passed);
      tower.group.position.y = -down * (tower.top + 0.1);
      tower.group.visible = down < 1;
      if (risen < 1) moving = true;
    });

    for (const { from, length, walked } of paths) walked.scale.z = Math.max(0.0001, Math.min(length, from - look.z));

    const drawLinks = Math.abs(at - focused) < 0.3 && towers[focused].focus > 0.6;
    link = drawLinks ? (still ? 1 : Math.min(1, link + delta / 1.1)) : 0;
    if (drawLinks && link < 1) moving = true;
    for (const { from, line } of links) {
      line.visible = from === focused && link > 0;
      line.geometry.setDrawRange(0, Math.ceil(easeOut(link) * 73));
    }

    renderer.render(scene, camera);
    placeLabels();
    if (moving) wake(); // nothing is drawn while the picture is at rest
  }

  // Names the next few towers, skipping any that would overlap. The list names the selected one.
  function placeLabels() {
    const placed: { x: number; y: number; w: number }[] = [];
    const shown = new Set<number>();
    for (const i of [focused + 1, focused + 2, focused + 3]) {
      const tower = towers[i];
      if (!tower) continue;
      spot.copy(tower.group.position);
      spot.y += tower.top + 1;
      spot.project(camera);
      const w = (tower.labelWidth ||= tower.label.offsetWidth);
      const x = ((spot.x + 1) / 2) * width;
      const y = ((1 - spot.y) / 2) * height;
      const fits = spot.z < 1 && x - w / 2 > 4 && x + w / 2 < right - 4 && y > 28 && y < height;
      if (!fits || placed.some((other) => Math.abs(other.x - x) < (other.w + w) / 2 + 10 && Math.abs(other.y - y) < 30)) continue;
      placed.push({ x, y, w });
      shown.add(i);
      tower.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
    towers.forEach(({ label }, i) => label.classList.toggle("shown", shown.has(i)));
  }

  function wake() {
    if (!frame && onScreen && started && !document.hidden) frame = requestAnimationFrame(render);
  }

  // ---- Pointer ----
  const events = new AbortController();
  const { signal } = events;
  const raycaster = new Raycaster();
  const towerUnder = (event: MouseEvent): number | undefined => {
    const box = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2),
      camera,
    );
    return raycaster.intersectObjects(hits, false).find(({ object }) => object.parent?.visible)?.object.userData.number as number | undefined;
  };
  // Drag to look around. The camera eases back when you let go.
  let grab: { x: number; y: number } | undefined;
  let dragged = false;
  canvas.addEventListener("pointerdown", (event) => {
    grab = { x: event.clientX, y: event.clientY };
    dragged = false;
  }, { signal });
  addEventListener("pointermove", (event) => {
    if (grab) {
      const x = event.clientX - grab.x;
      const y = event.clientY - grab.y;
      dragged ||= Math.hypot(x, y) > 6;
      if (dragged) turnTo.set(Math.max(-1.2, Math.min(1.2, -x * 0.005)), Math.max(-0.8, Math.min(1, y * 0.004)));
    }
    if (event.pointerType === "mouse") {
      if (!still) tiltTo.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
      if (event.target === canvas) canvas.style.cursor = grab ? "grabbing" : towerUnder(event) ? "pointer" : "grab";
    }
    wake();
  }, { signal, passive: true });
  for (const type of ["pointerup", "pointercancel"] as const) {
    addEventListener(type, () => {
      grab = undefined;
      turnTo.set(0, 0);
      wake();
    }, { signal });
  }
  canvas.addEventListener("click", (event) => {
    const number = dragged ? undefined : towerUnder(event);
    if (number) onPick(number);
  }, { signal });
  document.addEventListener("visibilitychange", wake, { signal });

  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    wake();
  });
  seen.observe(stage);

  return {
    /** `position` can sit between two stops: 1.5 is halfway from the first to the second. */
    moveTo(position: number, selected: number) {
      target = position - 1;
      if (focused !== selected - 1) link = 0;
      focused = selected - 1;
      if (!started) at = target;
      started = true;
      wake();
    },
    /** Colors in the plates of finished steps. */
    setSteps(number: number, steps: boolean[]) {
      stops[number - 1].steps = steps;
      towers[number - 1].drawn = -1;
      wake();
    },
    /** `listStart` is where the list begins, in pixels from the left edge. */
    resize(listStart: number) {
      width = stage.clientWidth;
      height = stage.clientHeight;
      if (!width || !height) return;
      right = Math.min(width, listStart);
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(width, height);
      camera.aspect = width / height;
      // Slide the picture, so the selected tower sits in the open part.
      camera.setViewOffset(width, height, (width - right) / 2, 0, width, height);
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
        const one = material as (Material & { map?: Texture }) | undefined;
        one?.map?.dispose();
        one?.dispose();
      });
      lamp.dispose();
      studio.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labels.remove();
    },
  };
}
