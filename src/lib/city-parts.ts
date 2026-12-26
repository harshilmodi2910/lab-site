// Textures, shaders and scenery for the 3D city in city.ts.
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NearestFilter,
  Object3D,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  type Texture,
  Vector3,
} from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { makeRoofKit } from "./city-street";
import { LOGO_STROKES } from "./logo";

export const HAZE = "#0a131d"; // what distant buildings fade into
export const DETAIL = 1; // layer for small things that are left out of the reflections, to keep it fast

/** Random numbers that come out the same on every visit. */
export function makeRandom(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function draw(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export const makeGlow = (): Texture =>
  draw(128, 128, (context) => {
    const fade = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, "rgb(255 255 255 / 0.9)");
    fade.addColorStop(0.3, "rgb(255 255 255 / 0.28)");
    fade.addColorStop(1, "rgb(255 255 255 / 0)");
    context.fillStyle = fade;
    context.fillRect(0, 0, 128, 128);
  });

/** Lit windows, four to each face of a six-sided tower. */
export function makeWindows(floors: number, colors: string[], lit: number, random: () => number): Texture {
  const cell = 16;
  const texture = draw(24 * cell, floors * cell, (context) => {
    context.fillStyle = "#000";
    context.fillRect(0, 0, 24 * cell, floors * cell);
    for (let floor = 0; floor < floors; floor++) {
      const busy = random() < 0.18 ? 0.95 : lit; // now and then a whole floor is working late
      for (let column = 0; column < 24; column++) {
        const on = random() < busy;
        context.globalAlpha = on ? 0.45 + random() * 0.55 : 0.07;
        context.fillStyle = colors[Math.floor(random() * colors.length)];
        const x = column * cell + 3;
        const y = floor * cell + 4;
        context.fillRect(x, y, 10, 9);
        if (!on) continue;
        // Blinds at different heights, a ceiling light, and now and then someone at the window.
        context.globalAlpha = 0.62;
        context.fillStyle = "#000";
        context.fillRect(x, y, 10, Math.floor(random() ** 2 * 7));
        context.fillRect(x, y + 7, 10, 2);
        if (random() < 0.14) context.fillRect(x + 2 + Math.floor(random() * 5), y + 3, 2, 6);
      }
    }
  });
  texture.anisotropy = 4;
  return texture;
}

/** A tool icon as a floating sign. */
export function makeSign(icon: string, color: string, size: number, ready: () => void): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const image = new Image();
  image.onload = () => {
    canvas.getContext("2d")!.drawImage(image, 12, 12, 104, 104);
    texture.needsUpdate = true;
    ready();
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="104" height="104" viewBox="0 0 24 24" color="${color}">${icon}</svg>`;
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  const sign = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sign.scale.setScalar(size);
  return sign;
}

/** Stars, a glow on the horizon, and the site's logo hanging there like a moon. */
export function makeSky(signal: string, text: string): { sky: Group; mood: Color } {
  const sky = new Group();
  const mood = new Color(signal); // the glow on the horizon, which changes with each phase
  const dome = new Mesh(
    new SphereGeometry(230, 32, 20),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { haze: { value: new Color(HAZE) }, signal: { value: mood } },
      vertexShader: `varying vec3 way; void main() { way = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 haze; uniform vec3 signal; varying vec3 way;
        void main() {
          float up = max(way.y, 0.0);
          float ahead = pow(max(-way.z, 0.0), 6.0);
          vec3 color = mix(haze, vec3(0.0015, 0.003, 0.006), smoothstep(0.0, 0.45, up));
          color += signal * exp(-up * 15.0) * ahead * 0.075;
          color += vec3(0.05, 0.13, 0.3) * exp(-up * 6.0) * 0.13;
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -3;

  const random = makeRandom(11);
  const places = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) {
    const turn = random() * Math.PI * 2;
    const up = 0.1 + random() * 0.85;
    const flat = Math.sqrt(1 - up * up);
    places.set([Math.cos(turn) * flat * 220, up * 220, Math.sin(turn) * flat * 220], i * 3);
  }
  const stars = new Points(
    new BufferGeometry().setAttribute("position", new BufferAttribute(places, 3)),
    new PointsMaterial({ color: text, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.55, fog: false, depthWrite: false }),
  );
  stars.renderOrder = -2;

  const logo = draw(512, 512, (context) => {
    context.scale(16, 16);
    context.strokeStyle = signal;
    context.lineJoin = context.lineCap = "round";
    context.lineWidth = 0.7;
    for (const stroke of LOGO_STROKES) context.stroke(new Path2D(stroke));
  });
  const moon = new Sprite(new SpriteMaterial({ map: logo, transparent: true, opacity: 0.6, fog: false, depthWrite: false }));
  moon.scale.setScalar(30);
  moon.position.set(16, 17, -200);
  moon.renderOrder = -1;

  sky.add(dome, stars, moon);
  return { sky, mood };
}

/** The rest of the city, on both sides of the road. */
export function makeSuburbs(end: number, road: Vector3[], surface: string, lights: string[], clear: Vector3[]): { suburbs: Group; peaks: Vector3[] } {
  const sizes = [0.5, 1.4, 2.8, 4.8, 7.5, 11];
  const spots: { x: number; z: number; turn: number }[][] = sizes.map(() => []);
  const random = makeRandom(7);
  let nearest = 0;
  for (let row = 0, z = 30; z > end - 100; z -= 3, row++) {
    while (nearest < road.length - 1 && Math.abs(road[nearest + 1].z - z) < Math.abs(road[nearest].z - z)) nearest++;
    for (let x = -66 + (row % 2) * 1.75; x < 66; x += 3.5) {
      const away = Math.abs(x - road[nearest].x);
      const chance = random();
      const size = random();
      const turn = random();
      if (away < 9 || chance < 0.16 || row % 9 === 4) continue; // every ninth row is a cross street
      if (clear.some((spot) => Math.hypot(spot.x - x, spot.z - z) < 10.5)) continue; // room for the landmarks
      const tall = Math.min(sizes.length - 0.01, size ** 1.7 * (1.6 + (away - 9) * 0.16));
      spots[Math.floor(tall)].push({ x, z, turn: (Math.floor(turn * 6) * Math.PI) / 3 });
    }
  }

  const suburbs = new Group();
  const peaks: Vector3[] = []; // the tallest roofs, which get warning lights
  const kit = makeRoofKit();
  const metal = new MeshStandardMaterial({ color: "#2a3543", roughness: 0.6, metalness: 0.4 });
  const holder = new Object3D();
  sizes.forEach((height, i) => {
    const windows = makeWindows(Math.max(1, Math.round(height / 0.42)), lights, 0.2, random);
    windows.wrapS = RepeatWrapping;
    const side = new MeshStandardMaterial({
      color: surface,
      roughness: 0.6,
      metalness: 0.3,
      emissive: "#fff",
      emissiveMap: windows,
      emissiveIntensity: i === 0 ? 0 : 0.5,
    });
    const top = new MeshStandardMaterial({ color: surface, roughness: 0.8 });
    const radius = 1.62 - i * 0.07;
    const mesh = new InstancedMesh(new CylinderGeometry(radius, radius, height, 6).translate(0, height / 2, 0), [side, top, top], spots[i].length);
    spots[i].forEach(({ x, z, turn }, at) => {
      holder.position.set(x, 0, z);
      holder.rotation.y = turn;
      holder.updateMatrix();
      mesh.setMatrixAt(at, holder.matrix);
    });
    mesh.frustumCulled = false;
    suburbs.add(mesh);
    if (i < 2) return;
    const roofs = new InstancedMesh(kit, metal, spots[i].length);
    spots[i].forEach(({ x, z, turn }, at) => {
      holder.position.set(x, height, z);
      holder.rotation.y = turn + 0.5;
      holder.updateMatrix();
      roofs.setMatrixAt(at, holder.matrix);
      if (i >= 4 && at % 3 === 0) peaks.push(new Vector3(x, height + 0.5, z));
    });
    roofs.frustumCulled = false;
    roofs.layers.set(DETAIL);
    suburbs.add(roofs);
  });
  return { suburbs, peaks };
}

const GROUND_VERTEX = `
  uniform mat4 textureMatrix; varying vec4 mirrored; varying vec3 place;
  void main() {
    mirrored = textureMatrix * vec4(position, 1.0);
    place = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const GROUND_FRAGMENT = `
  uniform vec3 color; uniform vec3 haze; uniform sampler2D tDiffuse; uniform float shine; uniform float time;
  varying vec4 mirrored; varying vec3 place;
  // Distance to the nearest edge of a hexagon tile.
  float tile(vec2 p) {
    vec2 s = vec2(1.0, 1.7320508);
    vec2 a = mod(p, s) - s * 0.5;
    vec2 b = mod(p - s * 0.5, s) - s * 0.5;
    vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
    return 0.5 - max(dot(g, vec2(0.5, 0.8660254)), g.x);
  }
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  // Rings that spread where raindrops land.
  float ripple(vec2 p, float seed) {
    vec2 cell = floor(p);
    float chance = hash(cell + seed);
    float age = fract(time * 0.8 + chance);
    vec2 middle = vec2(0.5) + (vec2(hash(cell + floor(time * 0.8 + chance) + seed), hash(cell - floor(time * 0.8 + chance) - seed)) - 0.5) * 0.4;
    float gap = distance(fract(p), middle) - age * 0.3;
    return smoothstep(0.045, 0.0, abs(gap)) * (1.0 - age) * step(0.001, time);
  }
  void main() {
    float away = distance(place, cameraPosition);
    float edge = 1.0 - smoothstep(0.0, 0.018 + away * 0.0009, tile(place.xz / 2.6));
    vec3 result = vec3(0.004, 0.007, 0.011) + color * edge * 0.06;
    if (shine > 0.0) {
      // Smeared up and down, like lights on a wet street.
      float drops = (ripple(place.xz * 1.5, 1.0) + ripple(place.xz * 2.1 + 0.4, 7.0)) * smoothstep(42.0, 14.0, away);
      vec2 at = mirrored.xy / mirrored.w + drops * 0.012;
      result += vec3(0.05, 0.07, 0.1) * drops * 0.35;
      vec3 wet = vec3(0.0);
      for (int i = -3; i <= 3; i++) wet += texture2D(tDiffuse, at + vec2(sin(place.z * 3.0 + place.x) * 0.0012, float(i) * 0.0045)).rgb;
      result += min(wet / 7.0, vec3(1.0)) * shine * (1.0 - edge * 0.5);
    }
    gl_FragColor = vec4(mix(result, haze, smoothstep(30.0, 105.0, away)), 1.0);
    #include <colorspace_fragment>
  }`;

/** A tiled ground. The shiny one draws the whole city a second time, so only fast screens get it. */
export function makeGround(end: number, color: string, shiny: boolean): Mesh & { dispose?: () => void } {
  const shape = new PlaneGeometry(420, -end + 420);
  const shader = {
    name: "Ground",
    uniforms: {
      color: { value: new Color(color) },
      haze: { value: new Color(HAZE) },
      shine: { value: shiny ? 0.42 : 0 },
      time: { value: 0 },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
    },
    vertexShader: GROUND_VERTEX,
    fragmentShader: GROUND_FRAGMENT,
  };
  let ground: Mesh;
  if (shiny) {
    ground = new Reflector(shape, { color, textureWidth: 768, textureHeight: 512, clipBias: 0.003, multisample: 0, shader });
  } else {
    ground = new Mesh(
      shape,
      new ShaderMaterial({ ...shader, vertexShader: GROUND_VERTEX.replace("textureMatrix * vec4(position, 1.0)", "vec4(1.0)").replace("uniform mat4 textureMatrix;", "") }),
    );
  }
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, end / 2);
  return ground;
}

/** A light beam along a curve. `reveal` runs from 0 to 1 as it shoots out. It starts faint, so many can share a roof. */
export function makeBeam(color: string, strength: number): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { color: { value: new Color(color) }, strength: { value: strength }, reveal: { value: 0 }, time: { value: 0 } },
    vertexShader: `varying float along; void main() { along = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 color; uniform float strength; uniform float reveal; uniform float time; varying float along;
      void main() {
        if (along > reveal) discard;
        float pulse = pow(fract(along * 2.0 - time * 0.55), 7.0);
        float tip = reveal < 1.0 ? smoothstep(reveal - 0.12, reveal, along) : 0.0;
        float soft = mix(0.25, 1.0, smoothstep(0.0, 0.3, along)) * strength;
        gl_FragColor = vec4(color * (0.6 + pulse + tip), (0.5 + pulse * 0.5) * soft);
        #include <colorspace_fragment>
      }`,
  });
}

/** A column of light: it marks the current mission from far away, and makes the searchlights. */
export function makeBeacon(color: string, strength = 0.42, spread = 0.5): Mesh {
  return new Mesh(
    new CylinderGeometry(spread, 0.3, 46, 16, 1, true).translate(0, 23, 0),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { color: { value: new Color(color) } },
      vertexShader: `varying float up; varying vec3 side; varying vec3 eye; void main() { up = uv.y; side = normalize(normalMatrix * normal); vec4 at = modelViewMatrix * vec4(position, 1.0); eye = normalize(-at.xyz); gl_Position = projectionMatrix * at; }`,
      fragmentShader: `uniform vec3 color; varying float up; varying vec3 side; varying vec3 eye;
        void main() { gl_FragColor = vec4(color, pow(clamp(1.0 - up, 0.0, 1.0), 1.6) * pow(clamp(dot(side, eye), 0.0, 1.0), 1.5) * ${strength.toFixed(2)});
        #include <colorspace_fragment>
        }`,
    }),
  );
}

/** Small lights that stream past above the city. */
export function makeTraffic(count: number, colors: string[], length: number): InstancedMesh {
  const mesh = new InstancedMesh(
    new CylinderGeometry(0.035, 0.035, length, 5).rotateX(Math.PI / 2),
    new MeshBasicMaterial({ color: "#fff" }),
    count,
  );
  for (let i = 0; i < count; i++) mesh.setColorAt(i, new Color(colors[i % colors.length]));
  mesh.frustumCulled = false;
  return mesh;
}

/** Crisp windows up close, without shimmer far away. */
export function crisp(texture: Texture): Texture {
  texture.magFilter = NearestFilter;
  return texture;
}
