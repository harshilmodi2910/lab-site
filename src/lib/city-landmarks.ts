// One giant landmark for each phase of the roadmap, plus the drone, rain and searchlights.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { makeRandom } from "./city-parts";

export type SceneName = "radar" | "cloud" | "shield" | "mind" | "hive";

export interface Landmark {
  group: Group;
  update: (clock: number) => void;
}

interface Look {
  color: string;
  text: string;
  surface: string;
}

const lines = (color: string, opacity = 1) => new LineBasicMaterial({ color, transparent: true, opacity });
const neon = (color: string, opacity = 1) => new MeshBasicMaterial({ color, transparent: true, opacity, side: DoubleSide });
const solid = (surface: string, color: string) =>
  new MeshStandardMaterial({ color: surface, roughness: 0.5, metalness: 0.5, emissive: color, emissiveIntensity: 0.06 });

function base({ color, surface }: Look, radius: number): Group {
  const group = new Group();
  for (const [size, y] of [[radius, 0.2], [radius * 0.82, 0.55]]) {
    const shape = new CylinderGeometry(size, size * 1.04, 0.36, 6).translate(0, y, 0);
    group.add(new Mesh(shape, solid(surface, color)), new LineSegments(new EdgesGeometry(shape), lines(color, 0.8)));
  }
  return group;
}

const BUILDERS: Record<SceneName, (look: Look) => Landmark> = {
  // Detection: a radar dish turning on a mast, with its sweep on the ground.
  radar(look) {
    const group = base(look, 4);
    const mast = new CylinderGeometry(0.35, 1.3, 9, 6, 5, true).translate(0, 5, 0);
    group.add(new Mesh(mast, solid(look.surface, look.color)), new LineSegments(new EdgesGeometry(mast, 0), lines(look.color, 0.6)));
    const head = new Group();
    head.position.y = 10.4;
    const bowl = new SphereGeometry(4.6, 24, 6, 0, Math.PI * 2, 0, 0.82).translate(0, -4.6, 0).rotateX(-Math.PI / 2 - 0.35);
    head.add(
      new Mesh(bowl, new MeshStandardMaterial({ color: look.surface, side: DoubleSide, roughness: 0.4, metalness: 0.6, emissive: look.color, emissiveIntensity: 0.16 })),
      new LineSegments(new EdgesGeometry(bowl, 0), lines(look.color, 0.55)),
    );
    const horn = new Mesh(new SphereGeometry(0.28, 12, 8), neon(look.text));
    horn.position.set(0, 1.1, 3);
    head.add(horn);
    const sweep = new Group();
    for (let i = 0; i < 14; i++) {
      const slice = new Mesh(new RingGeometry(4.6, 9, 4, 1, i * 0.075, 0.075), neon(look.color, 0.3 * (i / 14) ** 2));
      slice.material.depthWrite = false;
      sweep.add(slice);
    }
    sweep.rotation.x = -Math.PI / 2;
    sweep.position.y = 0.12;
    for (const radius of [6, 7.5, 9]) {
      const ring = new Mesh(new TorusGeometry(radius, 0.03, 4, 48).rotateX(Math.PI / 2), neon(look.color, 0.5));
      ring.position.y = 0.1;
      group.add(ring);
    }
    group.add(head, sweep);
    return {
      group,
      update(clock) {
        head.rotation.y = clock * 0.55;
        sweep.rotation.z = clock * 1.1;
      },
    };
  },

  // Cloud: a cloud of data floating over its servers, with streams running between them.
  cloud(look) {
    const group = base(look, 4);
    const random = makeRandom(5);
    for (let i = 0; i < 6; i++) {
      const rack = new CylinderGeometry(0.75, 0.75, 2.4, 4).translate(Math.sin((i * Math.PI) / 3) * 2.2, 1.9, Math.cos((i * Math.PI) / 3) * 2.2);
      group.add(new Mesh(rack, solid(look.surface, look.color)), new LineSegments(new EdgesGeometry(rack), lines(look.color, 0.8)));
    }
    const cloud = new Group();
    const puffs = [[0, 0, 0, 2.7], [-2.9, -0.4, 0.2, 2], [2.9, -0.3, -0.2, 2.1], [-1.3, 1.4, -0.4, 1.8], [1.5, 1.6, 0.3, 1.9], [4.6, -0.8, 0, 1.2], [-4.5, -0.9, 0, 1.2]];
    for (const [x, y, z, size] of puffs) {
      const shape = new IcosahedronGeometry(size, 1);
      const puff = new Group();
      puff.add(
        new Mesh(shape, new MeshStandardMaterial({ color: look.surface, transparent: true, opacity: 0.75, emissive: look.color, emissiveIntensity: 0.14, flatShading: true })),
        new LineSegments(new EdgesGeometry(shape), lines(look.color, 0.6)),
      );
      puff.position.set(x, y, z);
      cloud.add(puff);
    }
    const drops = new Float32Array(150 * 3);
    const speeds = Array.from({ length: 150 }, (_, i) => {
      const side = Math.floor(random() * 6);
      drops.set([Math.sin((side * Math.PI) / 3) * 2.2 + (random() - 0.5) * 0.7, random() * 7, Math.cos((side * Math.PI) / 3) * 2.2 + (random() - 0.5) * 0.7], i * 3);
      return (random() < 0.5 ? -1 : 1) * (1.2 + random() * 1.6);
    });
    const spots = new BufferAttribute(drops, 3);
    const start = drops.slice();
    const streams = new Points(new BufferGeometry().setAttribute("position", spots), new PointsMaterial({ color: look.text, size: 0.13, transparent: true, opacity: 0.9 }));
    streams.position.y = 3.1;
    streams.frustumCulled = false;
    group.add(cloud, streams);
    return {
      group,
      update(clock) {
        cloud.position.y = 11.2 + Math.sin(clock * 0.7) * 0.35;
        cloud.rotation.y = Math.sin(clock * 0.25) * 0.25;
        speeds.forEach((speed, i) => spots.setY(i, (((start[i * 3 + 1] + speed * clock) % 7) + 7) % 7));
        spots.needsUpdate = true;
      },
    };
  },

  // Zero Trust: a keyhole core behind three walls that never line up for long.
  shield(look) {
    const group = base(look, 3.2);
    const core = new Group();
    core.position.y = 6.4;
    const key = new Mesh(new TorusGeometry(0.95, 0.28, 8, 6), neon(look.text));
    key.position.y = 0.9;
    const stem = new Mesh(new CylinderGeometry(0.22, 0.6, 2.3, 6), neon(look.text));
    stem.position.y = -0.9;
    core.add(key, stem);
    const walls = [3.2, 4.5, 5.8].map((radius, i) => {
      const wall = new Group();
      // Each wall is a hexagon with one side left open.
      const shape = new CylinderGeometry(radius, radius, 5.4 - i * 0.9, 5, 1, true, 0, (Math.PI * 5) / 3);
      wall.add(
        new Mesh(shape, new MeshBasicMaterial({ color: look.color, transparent: true, opacity: 0.09, side: DoubleSide, depthWrite: false, blending: AdditiveBlending })),
        new LineSegments(new EdgesGeometry(shape), lines(look.color, 0.95 - i * 0.18)),
      );
      wall.position.y = 6.2;
      return wall;
    });
    const dome = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(7.6, 1)), lines(look.color, 0.22));
    dome.position.y = 5;
    group.add(core, ...walls, dome);
    return {
      group,
      update(clock) {
        core.rotation.y = clock * 0.5;
        walls.forEach((wall, i) => (wall.rotation.y = clock * (i % 2 ? -0.35 : 0.28) * (1 + i * 0.25) + i * 2));
        dome.rotation.y = clock * 0.05;
      },
    };
  },

  // AI: a neural network the size of a building, thinking.
  mind(look) {
    const group = base(look, 3.4);
    const count = 130;
    const nodes = Array.from({ length: count }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / count;
      const turn = i * 2.39996;
      const flat = Math.sqrt(1 - y * y);
      const size = 4.6 + Math.sin(i * 7.3) * 0.55;
      return new Vector3(Math.cos(turn) * flat * size, y * size, Math.sin(turn) * flat * size);
    });
    const links: Vector3[] = [];
    nodes.forEach((node, a) => nodes.forEach((other, b) => b > a && node.distanceTo(other) < 1.75 && links.push(node, other)));
    const web = new BufferGeometry().setFromPoints(links);
    const phases = new Float32Array(links.length);
    links.forEach((spot, i) => (phases[i] = spot.y * 0.5 + spot.x * 0.35 + spot.z * 0.2));
    web.setAttribute("wave", new BufferAttribute(phases, 1));
    const thoughts = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { color: { value: new Color(look.color) }, time: { value: 0 } },
      vertexShader: `attribute float wave; varying float at; void main() { at = wave; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 color; uniform float time; varying float at;
        void main() { float fire = pow(0.5 + 0.5 * sin(at * 2.4 - time * 2.6), 8.0); gl_FragColor = vec4(color * (0.55 + fire * 2.2), 0.4 + fire * 0.6);
        #include <colorspace_fragment>
        }`,
    });
    const mind = new Group();
    mind.position.y = 8;
    const core = new Mesh(new IcosahedronGeometry(1.5, 1), neon(look.color, 0.9));
    const shell = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(2.3, 1)), lines(look.text, 0.4));
    mind.add(new LineSegments(web, thoughts), new Points(new BufferGeometry().setFromPoints(nodes), new PointsMaterial({ color: look.text, size: 0.2 })), core, shell);
    group.add(mind);
    return {
      group,
      update(clock) {
        thoughts.uniforms.time.value = clock;
        mind.rotation.y = clock * 0.16;
        shell.rotation.set(clock * 0.3, clock * -0.4, 0);
        core.scale.setScalar(1 + Math.sin(clock * 2.6) * 0.07);
      },
    };
  },

  // Extra labs: a honeycomb of loose cells, for the honeypot and friends.
  hive(look) {
    const group = base(look, 3.4);
    const cells: { cell: Group; y: number }[] = [];
    const shape = new CylinderGeometry(1.25, 1.25, 0.9, 6).rotateX(Math.PI / 2).rotateZ(Math.PI / 6);
    const outline = new EdgesGeometry(shape);
    for (let row = -2; row <= 2; row++) {
      for (let column = -2; column <= 2; column++) {
        if (Math.abs(row + column) > 2) continue;
        const cell = new Group();
        const bright = (row * 3 + column * 5 + 40) % 4 === 0;
        cell.add(new Mesh(shape, bright ? neon(look.color, 0.55) : solid(look.surface, look.color)), new LineSegments(outline, lines(look.color, 0.85)));
        cell.position.set((column + row / 2) * 2.4, 8 + row * 2.08, 0);
        cells.push({ cell, y: cell.position.y });
        group.add(cell);
      }
    }
    return {
      group,
      update(clock) {
        cells.forEach(({ cell, y }, i) => {
          cell.position.z = Math.sin(clock * 0.9 + i * 0.8) * 0.8;
          cell.position.y = y + Math.sin(clock * 0.6 + i) * 0.08;
        });
      },
    };
  },
};

export const makeLandmark = (name: SceneName, look: Look): Landmark => BUILDERS[name](look);

/** The drone you follow down the road. It points along its own +z. */
export function makeDrone(text: string, light: string, surface: string): { group: Group; spin: (clock: number) => void } {
  const group = new Group();
  const body = new CylinderGeometry(0.3, 0.42, 0.2, 6);
  group.add(new Mesh(body, solid(surface, text)), new LineSegments(new EdgesGeometry(body), lines(text)));
  const eye = new Mesh(new SphereGeometry(0.09, 10, 8), neon(light));
  eye.position.set(0, 0, 0.4);
  group.add(eye);
  const rotors = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => {
    const arm = new CylinderGeometry(0.03, 0.03, 0.62, 5).rotateZ(Math.PI / 2).translate(0.5, 0, 0).rotateY(Math.atan2(-z, x));
    group.add(new Mesh(arm, neon(text, 0.7)));
    const rotor = new Group();
    rotor.add(new Mesh(new TorusGeometry(0.27, 0.022, 5, 20).rotateX(Math.PI / 2), neon(light)), new Mesh(new CylinderGeometry(0.012, 0.012, 0.5, 4).rotateZ(Math.PI / 2), neon(text, 0.6)));
    rotor.position.set(x * 0.57, 0.05, z * 0.57);
    group.add(rotor);
    return rotor;
  });
  // The headlight, wide at the far end.
  const beam = new Mesh(
    new CylinderGeometry(0.06, 1.15, 5, 18, 1, true).translate(0, -2.5, 0).rotateX(-Math.PI / 2 + 0.3),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { color: { value: new Color(text) } },
      vertexShader: `varying float near; void main() { near = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 color; varying float near; void main() { float close = clamp(near, 0.0, 1.0); gl_FragColor = vec4(color, close * close * 0.13); }`,
    }),
  );
  beam.position.z = 0.4;
  group.add(beam);
  return { group, spin: (clock) => rotors.forEach((rotor) => (rotor.rotation.y = clock * 26)) };
}

/** Light rain that stays around the camera. All the movement happens on the graphics card. */
export function makeRain(count: number, color: string): LineSegments<BufferGeometry, ShaderMaterial> {
  const random = makeRandom(31);
  const spots = new Float32Array(count * 6);
  const tails = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const drop = [random() * 60, random() * 34, random() * 60];
    spots.set([...drop, ...drop], i * 6);
    tails[i * 2 + 1] = 1;
  }
  const rain = new LineSegments(
    new BufferGeometry().setAttribute("position", new BufferAttribute(spots, 3)).setAttribute("tail", new BufferAttribute(tails, 1)),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { color: { value: new Color(color) }, time: { value: 0 } },
      vertexShader: `
        attribute float tail; uniform float time; varying float fade;
        void main() {
          vec3 box = vec3(60.0, 34.0, 60.0);
          float speed = 17.0 + mod(position.x * 7.0, 6.0);
          vec3 drop = position + vec3(time * 1.2, -time * speed, 0.0);
          vec3 corner = cameraPosition - box * vec3(0.5, 0.6, 0.95);
          drop = corner + mod(drop - corner, box) + vec3(-0.05, 0.75, 0.0) * tail;
          fade = (1.0 - tail) * step(0.0, drop.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(drop, 1.0);
        }`,
      fragmentShader: `uniform vec3 color; varying float fade; void main() { gl_FragColor = vec4(color, fade * 0.2); }`,
    }),
  );
  rain.frustumCulled = false;
  return rain;
}

/** One dash for every step of a project, in a ring. Finished steps turn green. */
export function makeStepRing(total: number, radius: number, color: string, done: string) {
  const group = new Group();
  const todo = new MeshBasicMaterial({ color, transparent: true, opacity: 0.45 });
  const finished = new MeshBasicMaterial({ color: done });
  const slice = (Math.PI * 2) / Math.max(1, total);
  const dash = new TorusGeometry(radius, 0.07, 5, 10, slice * 0.72).rotateX(Math.PI / 2);
  const dashes = Array.from({ length: total }, (_, i) => {
    const mesh = new Mesh(dash, todo);
    mesh.rotation.y = i * slice;
    group.add(mesh);
    return mesh;
  });
  return { group, set: (steps: boolean[]) => dashes.forEach((mesh, i) => (mesh.material = steps[i] ? finished : todo)) };
}
