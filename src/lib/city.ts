// The 3D city on the roadmap page. Each stop is a hexagonal tower beside a road, and
// the taller the tower, the more hours the project takes. Loaded only on that page.
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  EdgesGeometry,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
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
  Raycaster,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

export interface CityStop {
  number: number;
  title: string;
  phase: number;
  hours: number;
  capstone: boolean;
  mission: boolean;
  done: boolean;
  postponed: boolean;
  color: string;
}

interface Options {
  stops: CityStop[];
  colors: { bg: string; surface: string; line: string; text: string };
  still: boolean; // the viewer asked for less motion
  onPick: (number: number) => void;
}

const STEP = 10; // distance between stops
const PHASE_STEP = 17; // and across a phase gate
const INTRO = 2.2; // seconds
const TUBE = { steps: 600, sides: 6 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (value: number) => 1 - (1 - clamp(value)) ** 3;
const heightOf = (hours: number) => 1.6 + hours * 0.32;

export function createCity(stage: HTMLElement, { stops, colors, still, onPick }: Options) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const canvas = renderer.domElement;
  const labels = document.createElement("div");
  labels.className = "labels";
  stage.prepend(canvas, labels);

  const scene = new Scene();
  scene.background = new Color(colors.bg);
  scene.fog = new Fog(colors.bg, 26, 88);
  const camera = new PerspectiveCamera(42, 1, 0.1, 140);
  scene.add(new HemisphereLight("#9cc4ff", "#05070b", 1.1));
  const sun = new DirectionalLight("#cfe2ff", 1.6);
  sun.position.set(-12, 18, 8);
  scene.add(sun);

  // ---- The road ----
  let z = 0;
  const road = stops.map((stop, i) => {
    if (i > 0) z -= stops[i - 1].phase === stop.phase ? STEP : PHASE_STEP;
    return new Vector3(Math.sin(i * 0.62) * 3.6, 0.06, z);
  });
  const end = z;
  const curve = new CatmullRomCurve3(road);
  // Use the plain parameter, so stop 5 of 25 is always at 4/24 of the way along.
  curve.getPointAt = (u, target) => curve.getPoint(u, target);
  curve.getTangentAt = (u, target) => curve.getTangent(u, target);
  const along = (stop: number) => curve.getPoint(clamp(stop / Math.max(1, stops.length - 1)));

  const roadGeometry = (radius: number) => new TubeGeometry(curve, TUBE.steps, radius, TUBE.sides);
  scene.add(new Mesh(roadGeometry(0.09), new MeshBasicMaterial({ color: colors.line })));
  const lit = new Mesh(roadGeometry(0.14), new MeshBasicMaterial({ color: colors.text }));
  scene.add(lit);

  const glowTexture = makeGlow();
  const glow = (color: string, size: number, opacity: number) => {
    const sprite = new Sprite(
      new SpriteMaterial({ map: glowTexture, color, opacity, blending: AdditiveBlending, depthWrite: false, transparent: true }),
    );
    sprite.scale.setScalar(size);
    return sprite;
  };
  const packet = new Mesh(new SphereGeometry(0.24, 16, 12), new MeshBasicMaterial({ color: colors.text }));
  packet.add(glow(colors.text, 3, 0.6));
  scene.add(packet);

  // ---- Towers ----
  const targets: Object3D[] = [];
  const towers = stops.map((stop, i) => {
    const height = heightOf(stop.hours);
    const radius = stop.capstone ? 2.1 : 1.45;
    const side = i % 2 ? 1 : -1;
    const group = new Group();
    group.position.set(road[i].x + side * (radius + 1.7), 0, road[i].z);

    const shape = new CylinderGeometry(radius, radius, height, 6);
    shape.translate(0, height / 2, 0);
    const color = new Color(stop.color);
    const body = new MeshStandardMaterial({
      color: new Color(colors.surface).lerp(color, 0.12),
      emissive: color,
      emissiveIntensity: 0.05,
      roughness: 0.45,
      metalness: 0.35,
    });
    const mesh = new Mesh(shape, body);
    mesh.userData.number = stop.number;
    targets.push(mesh);

    const edge = new LineBasicMaterial({ color, transparent: true, opacity: stop.postponed ? 0.4 : 0.9 });
    const outline = new LineSegments(new EdgesGeometry(shape), edge);
    const floors = new LineSegments(
      ringLines(radius * 1.004, height),
      new LineBasicMaterial({ color, transparent: true, opacity: stop.postponed ? 0.08 : 0.22 }),
    );

    // The roof is solid once the project is under way.
    const roofShape = new CylinderGeometry(radius * 0.72, radius * 0.72, 0.12, 6);
    const active = stop.done || stop.mission;
    const roof = new Mesh(roofShape, new MeshBasicMaterial({ color: color.clone().multiplyScalar(active ? 1 : 0.35) }));
    roof.position.y = height + 0.06;

    const halo = glow(stop.color, radius * 7, 0);
    halo.position.y = height;
    halo.material.depthTest = false; // or the tower's own walls would cut into it
    group.add(mesh, outline, floors, roof, halo);

    let crystal: LineSegments | undefined;
    if (stop.capstone) {
      crystal = new LineSegments(new EdgesGeometry(new OctahedronGeometry(0.95)), new LineBasicMaterial({ color }));
      crystal.position.y = height + 2;
      group.add(crystal);
    }

    // A short line joins the tower to the road.
    const join = new BufferGeometry().setFromPoints([road[i], new Vector3(group.position.x, 0.06, group.position.z)]);
    scene.add(group, new Line(join, new LineBasicMaterial({ color: colors.line })));

    const label = document.createElement("span");
    const number = document.createElement("b");
    number.textContent = String(stop.number);
    label.append(number, ` ${stop.title}`);
    labels.append(label);
    return { group, height, radius, body, halo, crystal, label, focus: 0, top: height + (stop.capstone ? 3.6 : 1.1) };
  });

  // ---- Phase gates: the road passes through one before each new phase ----
  const gates: { at: number; material: MeshBasicMaterial }[] = [];
  stops.forEach((stop, i) => {
    if (i === 0 || stops[i - 1].phase === stop.phase) return;
    const material = new MeshBasicMaterial({ color: colors.text, transparent: true });
    const gate = new Mesh(new TorusGeometry(10, 0.07, 6, 6), material);
    gates.push({ at: i - 0.5, material });
    gate.position.copy(along(i - 0.5)).setY(5);
    gate.rotation.z = Math.PI / 6;
    scene.add(gate);
  });

  scene.add(makeSuburbs(end, road, colors.surface));

  // ---- Movement ----
  let target = 0;
  let at = 0;
  let focused = 0;
  let clock = 0;
  let last = 0;
  let frame = 0;
  let onScreen = true;
  let started = false;
  let width = 1;
  let height = 1;
  let free = 1; // share of the width that isn't behind the list
  const tilt = new Vector2();
  const tiltTo = new Vector2();
  const look = new Vector3();
  const spot = new Vector3();

  /** The point the camera follows: between the road and the nearest tower, so it sways gently. */
  const focusAt = (stop: number, out: Vector3) => {
    const low = Math.floor(stop);
    const high = Math.min(low + 1, stops.length - 1);
    const mix = stop - low;
    const smooth = mix * mix * (3 - 2 * mix);
    out.copy(towers[low].group.position).lerp(towers[high].group.position, smooth);
    out.y = towers[low].height + (towers[high].height - towers[low].height) * smooth;
    out.x += (along(stop).x - out.x) * 0.35;
    return out;
  };

  function render(now: number) {
    frame = 0;
    const delta = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    clock += delta;
    const ease = still ? 1 : 1 - Math.exp(-delta * 4.5);
    at += (target - at) * ease;
    if (Math.abs(target - at) < 0.001) at = target;
    tilt.lerp(tiltTo, ease);

    const arrive = still ? 1 : easeOut(clock / INTRO);
    focusAt(at, look);
    const tall = look.y;
    const back = height < 420 ? 1.2 : 1; // a short window needs more distance to fit a tower
    camera.position.set(
      look.x * 0.6 - 3 + tilt.x * 2.2 + (1 - arrive) * 16,
      8 + tall * 0.7 + tilt.y * 1.2 + (1 - arrive) * 30,
      look.z + (17 + tall * 0.8) * back + (1 - arrive) * 22,
    );
    camera.lookAt(look.x, tall * 0.5 + 0.6, look.z - 4);

    lit.geometry.setDrawRange(0, Math.floor(clamp(at / Math.max(1, stops.length - 1)) * TUBE.steps) * TUBE.sides * 6);
    packet.position.copy(along(at)).setY(0.4);

    // Gates fade once passed, before they swing close to the camera.
    for (const gate of gates) gate.material.opacity = 0.45 * (1 - clamp((at - gate.at - 0.2) / 0.6));

    towers.forEach((tower, i) => {
      // During the intro, towers rise out of the ground one after another.
      const risen = still ? 1 : easeOut((clock - 0.25 - Math.abs(i - at) * 0.09) / 1.1);
      // Once passed, they sink again, so a tall one never blocks the camera.
      const passed = clamp((at - i - 0.1) / 0.75);
      tower.group.scale.y = Math.max(0.001, risen * (1 - passed * passed * (3 - 2 * passed) * 0.93));
      if (tower.crystal) tower.crystal.visible = passed < 0.6;
      tower.focus += (Number(i === focused) - tower.focus) * ease;
      const pulse = stops[i].mission && !still ? 0.28 + Math.sin(clock * 2.6) * 0.1 : stops[i].mission || stops[i].done ? 0.28 : 0;
      tower.body.emissiveIntensity = 0.05 + tower.focus * 0.16;
      tower.halo.material.opacity = Math.max(pulse, tower.focus * 0.42);
      if (tower.crystal && !still) {
        tower.crystal.rotation.y = clock * 0.6 + i;
        tower.crystal.position.y = tower.height + 2 + Math.sin(clock * 1.4 + i) * 0.18;
      }
    });

    renderer.render(scene, camera);
    placeLabels();
    if (!still || at !== target) wake();
  }

  // Names the selected tower and the next few, skipping any that would overlap.
  function placeLabels() {
    const placed: { x: number; y: number; w: number }[] = [];
    const order = [focused, focused + 1, focused + 2, focused + 3];
    const shown = new Set<number>();
    for (const i of order) {
      const tower = towers[i];
      if (!tower) continue;
      spot.copy(tower.group.position).setY(tower.top * tower.group.scale.y).project(camera);
      const x = ((spot.x + 1) / 2) * width;
      let y = ((1 - spot.y) / 2) * height;
      if (i === focused) y = Math.max(y, 40); // the selected name always stays in view
      const w = tower.label.offsetWidth || 160;
      const fits = spot.z < 1 && x - w / 2 > 4 && x + w / 2 < width * free - 4 && y > 34 && y < height;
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
    return raycaster.intersectObjects(targets, false)[0]?.object.userData.number as number | undefined;
  };
  canvas.addEventListener("click", (event) => {
    const number = towerUnder(event);
    if (number) onPick(number);
  }, { signal: events.signal });
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    if (!still) tiltTo.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
    if (event.target === canvas) canvas.style.cursor = towerUnder(event) ? "pointer" : "";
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
      focused = selected - 1;
      if (!started) at = target;
      started = true;
      wake();
    },
    /** `freeShare` is how much of the width is in view, counting from the left. */
    resize(freeShare: number) {
      width = stage.clientWidth;
      height = stage.clientHeight;
      if (!width || !height) return;
      free = freeShare;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
      renderer.setSize(width, height);
      camera.aspect = width / height;
      // Slide the picture left, so the selected tower is centered in the open part.
      camera.setViewOffset(width, height, (width * (1 - free)) / 2, 0, width, height);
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
        for (const one of [material].flat()) (one as Material | undefined)?.dispose();
      });
      glowTexture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labels.remove();
    },
  };
}

/** One thin line around a tower for every floor. */
function ringLines(radius: number, height: number): BufferGeometry {
  const points: Vector3[] = [];
  const corner = (i: number, y: number) =>
    new Vector3(Math.sin((i * Math.PI) / 3) * radius, y, Math.cos((i * Math.PI) / 3) * radius);
  for (let y = 0.5; y < height - 0.2; y += 0.5) {
    for (let i = 0; i < 6; i++) points.push(corner(i, y), corner(i + 1, y));
  }
  return new BufferGeometry().setFromPoints(points);
}

/** Low, unlit blocks on both sides of the road. The same ones every time. */
function makeSuburbs(end: number, road: Vector3[], surface: string): InstancedMesh {
  const spots: { x: number; z: number; height: number }[] = [];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let nearest = 0;
  for (let row = 0, z = 26; z > end - 80; z -= 2.75, row++) {
    while (nearest < road.length - 1 && Math.abs(road[nearest + 1].z - z) < Math.abs(road[nearest].z - z)) nearest++;
    for (let x = -58 + (row % 2) * 1.6; x < 58; x += 3.2) {
      const away = Math.abs(x - road[nearest].x);
      const chance = random();
      const size = random();
      if (away < 8.5 || chance < 0.25) continue;
      spots.push({ x, z, height: 0.15 + size ** 3 * Math.min(9, (away - 7) * 0.42) });
    }
  }
  const mesh = new InstancedMesh(
    new CylinderGeometry(1.45, 1.45, 1, 6).translate(0, 0.5, 0),
    new MeshStandardMaterial({ color: surface, roughness: 0.7, metalness: 0.2 }),
    spots.length,
  );
  const holder = new Object3D();
  spots.forEach(({ x, z, height }, i) => {
    holder.position.set(x, 0, z);
    holder.scale.set(1, height, 1);
    holder.updateMatrix();
    mesh.setMatrixAt(i, holder.matrix);
  });
  mesh.frustumCulled = false;
  return mesh;
}

function makeGlow(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const fade = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgb(255 255 255 / 0.9)");
  fade.addColorStop(0.3, "rgb(255 255 255 / 0.28)");
  fade.addColorStop(1, "rgb(255 255 255 / 0)");
  context.fillStyle = fade;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}
