// The realistic parts of the 3D city: the road, cars, streetlights, trees, rooftops and weather.
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  type Material,
  type Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PMREMGenerator,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  type Texture,
  Vector3,
  type WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { DETAIL, makeRandom } from "./city-parts";

const LAMP = "#fff0dc"; // close to white, so it isn't mistaken for the amber of "in progress"
const WARNING = "#ff2418"; // tail lights and aircraft warning lights
export const ROAD_HALF = 1.05; // half the width of the road
export const LANE = 0.52;

type Place = (stop: number, out: Vector3) => Vector3;

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z);

/** Gives every corner of a shape one color, so merged parts can differ. */
function paint(shape: BufferGeometry, color: string): BufferGeometry {
  const { r, g, b } = new Color(color);
  const count = shape.getAttribute("position").count;
  return shape.setAttribute("color", new BufferAttribute(new Float32Array(Array.from({ length: count }, () => [r, g, b]).flat()), 3));
}

/** A strip that follows the road, between two distances from its middle. */
function strip(place: Place, from: number, to: number, inner: number, outer: number, height: number): BufferGeometry {
  const steps = Math.round((to - from) * 14);
  const spots: number[] = [];
  const uvs: number[] = [];
  const faces: number[] = [];
  const here = new Vector3();
  const next = new Vector3();
  let length = 0;
  for (let i = 0; i <= steps; i++) {
    const stop = from + ((to - from) * i) / steps;
    place(stop, here);
    place(stop + 0.02, next).sub(here).setY(0);
    length += (next.length() / 0.02) * ((to - from) / steps);
    next.normalize();
    for (const [side, u] of [[inner, 0], [outer, 1]]) {
      spots.push(here.x - next.z * side, height, here.z + next.x * side);
      uvs.push(u, length / 8);
    }
    if (i < steps) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const shape = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(spots), 3));
  shape.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2)).setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** Asphalt with worn paint and puddles. Puddles are thinner, so the wet ground shines through. */
function asphalt(): Texture {
  const random = makeRandom(41);
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1024;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "rgb(34 40 49 / 0.88)";
  context.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 9000; i++) {
    context.fillStyle = random() < 0.5 ? "rgb(60 68 78 / 0.35)" : "rgb(6 8 11 / 0.35)";
    context.fillRect(random() * 256, random() * 1024, 1.5, 1.5);
  }
  // Darker tracks where tires run.
  for (const x of [48, 92, 164, 208]) {
    const track = context.createLinearGradient(x - 14, 0, x + 14, 0);
    track.addColorStop(0, "transparent");
    track.addColorStop(0.5, "rgb(4 6 9 / 0.4)");
    track.addColorStop(1, "transparent");
    context.fillStyle = track;
    context.fillRect(x - 14, 0, 28, 1024);
  }
  context.fillStyle = "rgb(190 200 212 / 0.6)";
  context.fillRect(10, 0, 4, 1024);
  context.fillRect(242, 0, 4, 1024);
  context.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 16; i++) {
    const y = 60 + random() * 900;
    const size = 22 + random() * 38;
    context.save();
    context.translate(random() * 256, y);
    context.scale(1, 1.5);
    const puddle = context.createRadialGradient(0, 0, size * 0.35, 0, 0, size);
    puddle.addColorStop(0, "rgb(0 0 0 / 0.8)");
    puddle.addColorStop(1, "transparent");
    context.fillStyle = puddle;
    context.fillRect(-size, -size, size * 2, size * 2);
    context.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

export function makeRoad(place: Place, from: number, to: number): Group {
  const road = new Group();
  const surface = new Mesh(
    strip(place, from, to, -ROAD_HALF, ROAD_HALF, 0.03),
    new MeshStandardMaterial({ map: asphalt(), transparent: true, roughness: 0.45, metalness: 0.1, side: DoubleSide }),
  );
  surface.renderOrder = -1; // under the pools of light
  const paving = new MeshStandardMaterial({ color: "#1b222c", roughness: 0.8, side: DoubleSide });
  const curb = new MeshStandardMaterial({ color: "#465260", roughness: 0.7, side: DoubleSide });
  road.add(surface);
  for (const side of [-1, 1]) {
    road.add(new Mesh(strip(place, from, to, side * (ROAD_HALF + 0.05), side * (ROAD_HALF + 0.5), 0.07), paving));
    road.add(new Mesh(strip(place, from, to, side * ROAD_HALF, side * (ROAD_HALF + 0.05), 0.075), curb));
  }
  return road;
}

function still(mesh: InstancedMesh): InstancedMesh {
  mesh.frustumCulled = false; // the parts are spread along the whole road
  return mesh;
}

const additive = (map: Texture, color: string, opacity: number) =>
  new MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: AdditiveBlending });

/** Cars that point along their own +z, with headlights, tail lights and light on the road ahead. */
export function makeCars(count: number, glow: Texture): { group: Group; place: (i: number, matrix: Matrix4) => void; moved: () => void } {
  const wheel = (x: number, z: number) => paint(new CylinderGeometry(0.055, 0.055, 0.04, 10).rotateZ(Math.PI / 2).translate(x, 0.055, z), "#07090c");
  const cabin = new CylinderGeometry(0.15, 0.21, 0.1, 4, 1).rotateY(Math.PI / 4).scale(0.83, 1, 1.5).translate(0, 0.21, -0.04);
  const shell = mergeGeometries([
    paint(box(0.28, 0.09, 0.68, 0, 0.115, 0), "#ffffff"),
    paint(cabin, "#141b24"),
    ...[-0.13, 0.13].flatMap((x) => [wheel(x, 0.21), wheel(x, -0.21)]),
  ]);
  const body = still(new InstancedMesh(shell, new MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.6 }), count));
  const lamps = (z: number, color: string) => new InstancedMesh(
    mergeGeometries([box(0.07, 0.03, 0.02, -0.095, 0.13, z), box(0.07, 0.03, 0.02, 0.095, 0.13, z)]),
    new MeshBasicMaterial({ color }),
    count,
  );
  const front = still(lamps(0.345, "#ffffff"));
  const rear = still(lamps(-0.345, WARNING));
  const ahead = still(new InstancedMesh(new PlaneGeometry(0.85, 1.9).rotateX(-Math.PI / 2).translate(0, 0.045, 1.15), additive(glow, "#dfeaff", 0.42), count));
  const behind = still(new InstancedMesh(new PlaneGeometry(0.6, 0.7).rotateX(-Math.PI / 2).translate(0, 0.045, -0.55), additive(glow, WARNING, 0.4), count));
  const paints = ["#c9d2dc", "#3a4656", "#8a97a8", "#1d2733", "#5b6b80", "#e6edf3"];
  for (let i = 0; i < count; i++) body.setColorAt(i, new Color(paints[(i * 5) % paints.length]));
  const group = new Group();
  for (const part of [body, front, rear, ahead, behind]) {
    part.instanceMatrix = body.instanceMatrix; // every part moves with the body
    group.add(part);
  }
  return { group, place: (i, matrix) => body.setMatrixAt(i, matrix), moved: () => (body.instanceMatrix.needsUpdate = true) };
}

/** Streetlights and trees along both pavements, kept clear of the towers. */
export function makeStreetside(place: Place, stops: number, glow: Texture): Group {
  const holder = new Object3D();
  const middle = new Vector3();
  const next = new Vector3();
  const random = makeRandom(17);
  const spots = (parts: number[]) => {
    const found: Matrix4[] = [];
    for (let stop = -2; stop < stops + 5; stop++) {
      for (const part of parts) {
        for (const side of [-1, 1]) {
          const at = stop + part + (side > 0 ? 0.08 : 0);
          place(at, middle);
          place(at + 0.02, next).sub(middle).setY(0).normalize();
          holder.position.set(middle.x - next.z * side * (ROAD_HALF + 0.3), 0.07, middle.z + next.x * side * (ROAD_HALF + 0.3));
          holder.lookAt(middle.setY(0.07));
          found.push((holder.updateMatrix(), holder.matrix.clone()));
        }
      }
    }
    return found;
  };
  const group = new Group();
  const add = (shape: BufferGeometry, material: Material, places: Matrix4[]) => {
    const mesh = still(new InstancedMesh(shape, material, places.length));
    places.forEach((spot, i) => mesh.setMatrixAt(i, spot));
    mesh.layers.set(DETAIL);
    group.add(mesh);
  };

  // Lamps lean over the road, along their own +z.
  const lamps = spots([0.33, 0.67]);
  const pole = mergeGeometries([
    new CylinderGeometry(0.018, 0.032, 1.5, 6).translate(0, 0.75, 0),
    new CylinderGeometry(0.014, 0.014, 0.48, 5).rotateX(Math.PI / 2 - 0.16).translate(0, 1.53, 0.22),
    box(0.09, 0.03, 0.2, 0, 1.56, 0.46),
  ]);
  add(pole, new MeshStandardMaterial({ color: "#3b4757", roughness: 0.5, metalness: 0.7 }), lamps);
  // The bulbs do get reflected, through the glow around them.
  add(box(0.07, 0.012, 0.16, 0, 1.54, 0.46), new MeshBasicMaterial({ color: LAMP }), lamps);
  add(new PlaneGeometry(2.5, 2.5).rotateX(-Math.PI / 2).translate(0, 0.012, 0.5), additive(glow, LAMP, 0.2), lamps);
  // The light itself, caught by the rain.
  const shaft = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: { color: { value: new Color(LAMP) } },
    vertexShader: `varying float up; varying vec3 side; varying vec3 eye;
      void main() {
        up = uv.y;
        mat4 view = modelViewMatrix * instanceMatrix;
        vec4 at = view * vec4(position, 1.0);
        side = normalize(mat3(view) * normal);
        eye = normalize(-at.xyz);
        gl_Position = projectionMatrix * at;
      }`,
    // Soft at the sides, so it looks like lit air and not a solid cone.
    // The clamps matter: on shapes smaller than a pixel, these values can come out huge.
    fragmentShader: `uniform vec3 color; varying float up; varying vec3 side; varying vec3 eye;
      void main() {
        float height = clamp(up, 0.0, 1.0);
        gl_FragColor = vec4(color, height * height * pow(clamp(abs(dot(side, eye)), 0.0, 1.0), 3.0) * 0.07);
      }`,
  });
  add(new ConeGeometry(0.75, 1.5, 14, 1, true).translate(0, 0.78, 0.46), shaft, lamps);
  const heads = new BufferGeometry().setFromPoints(lamps.map((spot) => new Vector3(0, 1.52, 0.46).applyMatrix4(spot)));
  group.add(new Points(heads, new PointsMaterial({ map: glow, color: LAMP, size: 0.8, transparent: true, opacity: 0.5, depthWrite: false, blending: AdditiveBlending })));

  const trees = spots([0.42, 0.58]).filter(() => random() < 0.75);
  trees.forEach((spot) => {
    spot.decompose(holder.position, holder.quaternion, holder.scale);
    holder.rotation.set(0, random() * 6, 0);
    holder.scale.setScalar(0.75 + random() * 0.5);
    spot.copy((holder.updateMatrix(), holder.matrix));
  });
  const leaves = [[0, 0.78, 0, 0.27], [0.14, 0.66, 0.08, 0.19], [-0.13, 0.68, -0.07, 0.2], [0.02, 0.97, -0.03, 0.18]].map(([x, y, z, size]) =>
    paint(new IcosahedronGeometry(size, 1).translate(x, y, z), "#23382f"));
  const trunk = paint(new CylinderGeometry(0.022, 0.035, 0.6, 5).toNonIndexed().translate(0, 0.3, 0), "#2a2622");
  add(mergeGeometries([trunk, ...leaves]), new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }), trees);
  return group;
}

/** Air conditioners, vents and a water tank, for a roof about 1 unit across. */
export function makeRoofKit(): BufferGeometry {
  return mergeGeometries([
    box(0.4, 0.16, 0.26, 0.3, 0.08, 0.32),
    box(0.26, 0.13, 0.26, -0.36, 0.065, 0.36),
    box(0.5, 0.22, 0.34, -0.2, 0.11, -0.4),
    box(0.05, 0.05, 0.75, 0.08, 0.06, 0),
    new CylinderGeometry(0.13, 0.13, 0.26, 10).translate(0.4, 0.19, -0.3),
    new CylinderGeometry(0.06, 0.06, 0.12, 8).translate(0.3, 0.2, 0.32),
  ]);
}

/** An antenna with a warning light on top. */
export function makeAntenna(tall: number, warning: Material): Group {
  const group = new Group();
  const mast = mergeGeometries([
    new CylinderGeometry(0.012, 0.03, tall, 5).translate(0, tall / 2, 0),
    box(0.26, 0.014, 0.014, 0, tall * 0.62, 0),
    box(0.17, 0.014, 0.014, 0, tall * 0.76, 0),
  ]);
  const light = new Mesh(new SphereGeometry(0.055, 8, 6), warning);
  light.position.y = tall;
  group.add(new Mesh(mast, new MeshStandardMaterial({ color: "#7d8b9c", roughness: 0.4, metalness: 0.8 })), light);
  return group;
}

export const makeWarning = () => new MeshBasicMaterial({ color: WARNING, transparent: true });

/** Warning lights on the tall buildings in the background. */
export function makeWarnings(spots: Vector3[], glow: Texture): Points<BufferGeometry, PointsMaterial> {
  const lights = new Points(
    new BufferGeometry().setFromPoints(spots),
    new PointsMaterial({ map: glow, color: WARNING, size: 1.1, transparent: true, depthWrite: false, blending: AdditiveBlending }),
  );
  lights.frustumCulled = false;
  return lights;
}

/** How far through its cycle the moon is: 0 is new, 0.5 is full. */
export function moonPhase(date: Date): number {
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000;
  return (((days / 29.530588853) % 1) + 1) % 1;
}

/** The moon as it looks tonight, seen from the northern half of the world. */
export function makeMoon(glow: Texture, date = new Date()): Group {
  const size = 160;
  const turn = moonPhase(date) * Math.PI * 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(size, size);
  // The dark seas, roughly where they are on the real moon: x, y, radius, depth.
  const seas = [[-0.35, 0.35, 0.36, 0.3], [0.2, 0.42, 0.24, 0.3], [0.36, 0.14, 0.24, 0.28], [-0.55, -0.05, 0.34, 0.24], [0.62, 0.3, 0.13, 0.28], [-0.2, -0.32, 0.22, 0.2], [0.55, -0.1, 0.2, 0.18]];
  const random = makeRandom(3);
  const craters = Array.from({ length: 60 }, () => [random() * 2 - 1, random() * 2 - 1, 0.02 + random() * 0.05]);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = (column + 0.5) / (size / 2) - 1;
      const y = 1 - (row + 0.5) / (size / 2);
      const far = Math.hypot(x, y);
      if (far > 1) continue;
      const lit = Math.max(0, x * Math.sin(turn) - Math.sqrt(1 - far * far) * Math.cos(turn));
      let tone = 1;
      for (const [seaX, seaY, radius, depth] of seas) tone -= depth * Math.max(0, 1 - (Math.hypot(x - seaX, y - seaY) / radius) ** 3);
      for (const [craterX, craterY, radius] of craters) if (Math.abs(Math.hypot(x - craterX, y - craterY) - radius) < 0.012) tone += 0.09;
      const light = 0.05 + Math.min(1, lit ** 0.55) * Math.max(0.3, tone) * 0.62;
      image.data.set([light * 236, light * 240, light * 248, Math.min(1, (1 - far) * 40) * 255], (row * size + column) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const moon = new Group();
  const disc = new Sprite(new SpriteMaterial({ map: texture, transparent: true, fog: false, depthWrite: false }));
  disc.scale.setScalar(11);
  const bright = (1 - Math.cos(turn)) / 2;
  const halo = new Sprite(new SpriteMaterial({ map: glow, color: "#bcd0ee", opacity: 0.1 + bright * 0.28, transparent: true, fog: false, depthWrite: false, blending: AdditiveBlending }));
  halo.scale.setScalar(46);
  halo.renderOrder = disc.renderOrder = -1.8;
  moon.add(halo, disc);
  return moon;
}

/** Clouds that drift over the stars and moon. `flash` lights them from inside. */
export function makeClouds(mood: Color): Mesh<SphereGeometry, ShaderMaterial> {
  const clouds = new Mesh(
    new SphereGeometry(210, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new ShaderMaterial({
      side: BackSide,
      transparent: true,
      depthWrite: false,
      uniforms: { mood: { value: mood }, time: { value: 0 }, flash: { value: 0 }, where: { value: new Vector3(0, 0.3, -1) } },
      vertexShader: `varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 mood; uniform vec3 where; uniform float time; uniform float flash; varying vec3 way;
        float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
        }
        float cloud(vec2 p) {
          float sum = 0.0; float size = 0.5;
          for (int i = 0; i < 4; i++) { sum += noise(p) * size; p = mat2(1.6, 1.2, -1.2, 1.6) * p; size *= 0.5; }
          return sum;
        }
        void main() {
          vec3 dir = normalize(way);
          vec2 p = dir.xz / (dir.y + 0.16) * 1.7 + vec2(time * 0.012, time * 0.004);
          float thick = smoothstep(0.44, 0.8, cloud(p));
          float under = smoothstep(0.44, 0.8, cloud(p + vec2(0.0, 0.16)));
          vec3 color = vec3(0.012, 0.018, 0.028) + mood * exp(-dir.y * 5.0) * 0.05; // city light from below
          color += vec3(0.05, 0.065, 0.09) * max(0.0, thick - under);
          float near = pow(max(dot(dir, normalize(where)), 0.0), 14.0);
          color += vec3(0.55, 0.65, 0.9) * flash * near * (0.25 + thick);
          gl_FragColor = vec4(color, thick * 0.85 * smoothstep(0.0, 0.07, dir.y));
          #include <colorspace_fragment>
        }`,
    }),
  );
  clouds.renderOrder = -1.5;
  clouds.layers.set(DETAIL);
  return clouds;
}

/** What glass and metal reflect: a dark sky over a band of city light. */
export function makeSurroundings(renderer: WebGLRenderer): { texture: Texture; dispose: () => void } {
  const room = new Scene();
  const dome = new Mesh(
    new SphereGeometry(20, 24, 16),
    new ShaderMaterial({
      side: BackSide,
      vertexShader: `varying vec3 way; void main() { way = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 way; void main() {
        float band = exp(-abs(way.y - 0.06) * 9.0);
        float lights = step(0.62, fract(sin(floor(atan(way.x, way.z) * 9.0) * 12.9898) * 43758.5453));
        gl_FragColor = vec4(vec3(0.03, 0.05, 0.08) + vec3(0.32, 0.45, 0.65) * band * (0.35 + lights), 1.0);
      }`,
    }),
  );
  room.add(dome);
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.02);
  generator.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  return { texture: target.texture, dispose: () => target.dispose() };
}
