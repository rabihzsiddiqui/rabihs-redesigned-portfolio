// components/background/setup/buildSetup.ts
// Rabih's desk, modelled in code. 1 unit = 10 cm, the desk surface is y = 0,
// and +z points toward the viewer.
//
// Everything is built from primitives, so there are no model files to download.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import {
  createCodeTexture,
  createLaptopTexture,
  createMainScreen,
  createPhoneTexture,
  seeded,
  type MainScreen,
} from "./screens";

type V3 = [number, number, number];

export interface Setup {
  scene: THREE.Scene;
  mainScreen: MainScreen;
  /** Advances the ambient motion: wall light, dust, fans. */
  animate(time: number): void;
  dispose(): void;
}

// ── Materials ─────────────────────────────────────────────────────────────────

const std = (color: string, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function createMaterials() {
  return {
    black: std("#11141c", 0.45, 0.2),
    matte: std("#171b26", 0.8),
    rubber: std("#0d1018", 0.92),
    steel: std("#3b4354", 0.35, 0.8),
    silver: std("#aeb9cc", 0.28, 0.85),
    white: std("#e6ebf5", 0.38),
    armor: std("#dfe7f7", 0.42, 0.05),
    armorBlue: std("#2f56b8", 0.45, 0.1),
    armorDark: std("#20273c", 0.5, 0.25),
    gold: std("#f2a93b", 0.35, 0.4),
    red: std("#c5432f", 0.5),
    walnut: std("#5a3324", 0.5),
    rest: std("#8a6f60", 0.55),
    key: std("#262c3b", 0.6),
    leaf: std("#3f8f63", 0.65),
    rock: std("#4b5570", 0.95, 0, { flatShading: true }),
    crystal: std("#2b3352", 0.35, 0.2, { flatShading: true }),
    clear: std("#a9d4ff", 0.1, 0, { transparent: true, opacity: 0.45, emissive: "#2a6fd0", emissiveIntensity: 0.25 }),
    glass: std("#0a1024", 0.06, 0.1, { transparent: true, opacity: 0.5 }),
    glowBlue: new THREE.MeshBasicMaterial({ color: "#58a6ff", toneMapped: false }),
    glowWhite: new THREE.MeshBasicMaterial({ color: "#dcecff", toneMapped: false }),
    glowGreen: new THREE.MeshBasicMaterial({ color: "#6dffb0", toneMapped: false }),
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function add(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: V3 = [0, 0, 0],
  rotation: V3 = [0, 0, 0],
  scale: V3 = [1, 1, 1],
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const box = (w: number, h: number, d: number, r = 0.04) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

const cyl = (top: number, bottom: number, h: number, segments = 28) =>
  new THREE.CylinderGeometry(top, bottom, h, segments);

const cable = (points: V3[], radius: number, segments = 32) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, radius, 8);

/** Straight rod between two points. */
function rod(parent: THREE.Object3D, a: V3, b: V3, radius: number, material: THREE.Material) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const mesh = add(parent, cyl(radius, radius, from.distanceTo(to), 14), material);
  mesh.position.copy(from).lerp(to, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return mesh;
}

function group(parent: THREE.Object3D, position: V3, rotation: V3 = [0, 0, 0], scale = 1) {
  const g = new THREE.Group();
  g.position.set(...position);
  g.rotation.set(...rotation);
  g.scale.setScalar(scale);
  parent.add(g);
  return g;
}

/** Rounded slab lying flat, used for the desk mat. */
function slab(w: number, d: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r).quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d).quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Bend a flat panel so that its left and right edges curve toward the viewer. */
function curve<T extends THREE.BufferGeometry>(geometry: T, radius: number): T {
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    position.setZ(i, position.getZ(i) + radius - Math.sqrt(radius * radius - x * x));
  }
  geometry.computeVertexNormals();
  return geometry;
}

const screenMaterial = (map: THREE.Texture, brightness: number) =>
  new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(brightness), toneMapped: false });

// ── Wall with the aurora light behind the monitor ─────────────────────────────

function createWall() {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vPos = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vPos;
      uniform float uTime;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }

      void main() {
        vec2 p = vPos.xy - vec2(-0.6, 1.2);
        float r = length(p);
        float a = atan(p.x, p.y);
        float t = uTime * 0.05;

        // Soft and sharp beams that drift past each other
        float wide = noise(vec2(a * 3.2 + t, 4.0 + t * 0.5));
        float thin = pow(noise(vec2(a * 11.0 - t * 1.6, 9.0)), 2.2);
        float up = smoothstep(1.75, 0.25, abs(a));
        float fall = exp(-r * 0.115);
        float beams = (wide * 0.4 + thin * 1.9) * up * fall;

        vec3 blue = vec3(0.03, 0.17, 0.72);
        vec3 cyan = vec3(0.06, 0.55, 1.0);
        vec3 green = vec3(0.10, 0.85, 0.62);
        vec3 light = mix(blue, cyan, smoothstep(0.25, 0.85, thin + wide * 0.3));
        light = mix(light, green, smoothstep(0.58, 0.95, noise(vec2(a * 5.0 - t, 20.0))) * 0.6);

        // Orange-peel plaster, lit from below
        vec2 q = mat2(0.8, -0.6, 0.6, 0.8) * vPos.xy * 13.0;
        vec2 e = vec2(0.24, 0.18);
        float bump = noise(q + e) - noise(q - e);
        q = mat2(0.6, -0.8, 0.8, 0.6) * q * 1.9;
        bump += 0.6 * (noise(q + e) - noise(q - e));
        float plaster = 1.0 + bump * 0.34;

        vec3 base = mix(vec3(0.010, 0.022, 0.075), vec3(0.016, 0.06, 0.20), exp(-r * 0.12));
        vec3 color = (base + light * beams * 1.05) * plaster;
        color += (hash(gl_FragCoord.xy) - 0.5) / 255.0;

        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), material);
  wall.position.set(0, 8, -7);
  return { wall, material };
}

// ── Furniture and devices ─────────────────────────────────────────────────────

type Materials = ReturnType<typeof createMaterials>;

function addDesk(scene: THREE.Object3D, m: Materials) {
  add(scene, box(15.6, 0.34, 7, 0.08), m.walnut, [0.6, -0.17, -3.4]);
  add(scene, slab(12.4, 3.9, 0.04, 0.4), m.rubber, [-0.4, 0, -2.15]);
  for (const x of [-5.4, 6.6]) {
    add(scene, box(0.9, 7, 0.5), m.black, [x, -3.8, -3.4]);
    add(scene, box(1, 0.3, 6.4), m.black, [x, -7.3, -3.4]);
  }
}

function addMainMonitor(scene: THREE.Object3D, m: Materials, screen: MainScreen) {
  const g = group(scene, [-0.7, 4.45, -3.3]);
  add(g, curve(new THREE.BoxGeometry(7.36, 4.26, 0.22, 40, 1, 1), 15), m.black);
  const panel = new THREE.Mesh(curve(new THREE.PlaneGeometry(7.16, 4.04, 40, 1), 15), screenMaterial(screen.texture, 0.92));
  panel.position.set(0, 0.03, 0.125);
  g.add(panel);
  // Light strip under the bezel and the power LED
  add(g, box(1.7, 0.035, 0.05, 0.015), m.glowBlue, [-0.95, -2.16, 0.12]);
  add(g, box(0.16, 0.04, 0.05, 0.015), m.glowBlue, [3.25, -2.16, 0.5]);
  add(g, box(1.6, 1.6, 0.5, 0.2), m.matte, [0, 0, -0.35]);
  rod(scene, [-0.7, 4.4, -3.9], [-0.7, 0.2, -5.6], 0.16, m.black);
  add(scene, cyl(0.7, 0.8, 0.14), m.black, [-0.7, 0.07, -5.6]);

  const light = new THREE.RectAreaLight("#ffb676", 2.6, 7, 4);
  light.position.set(-0.7, 4.4, -3);
  light.lookAt(-0.7, 2.6, 6);
  scene.add(light);
}

function addVerticalMonitor(scene: THREE.Object3D, m: Materials) {
  const g = group(scene, [-6.85, 3.75, -1.9], [0, 0.55, 0]);
  add(g, box(3.86, 6.62, 0.2, 0.05), m.black);
  add(g, box(3.5, 6.2, 0.2, 0.08), m.steel, [0, 0, -0.14]);
  add(g, box(1.6, 2.4, 0.4, 0.15), m.matte, [0, 0, -0.38]);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 6.42), screenMaterial(createCodeTexture(), 0.8));
  panel.position.z = 0.105;
  g.add(panel);

  // Gas-spring arm
  add(scene, box(0.9, 0.26, 0.9, 0.06), m.black, [-4.7, 0.13, -4.4]);
  add(scene, cyl(0.17, 0.2, 1.1), m.black, [-4.7, 0.7, -4.4]);
  rod(scene, [-4.7, 1.1, -4.4], [-6.1, 3.2, -4.7], 0.2, m.matte);
  rod(scene, [-6.1, 3.2, -4.7], [-6.8, 3.75, -2.5], 0.17, m.matte);
  add(scene, cable([[-4.6, 0.3, -4.2], [-4.9, 1.4, -4.0], [-5.8, 2.9, -4.3], [-6.6, 3.2, -3]], 0.04), m.rubber);

  const light = new THREE.RectAreaLight("#7fa8ff", 1.8, 3.6, 6.2);
  light.position.set(-6.7, 3.75, -1.6);
  light.lookAt(0, 2, 6);
  scene.add(light);
}

function addKeys(parent: THREE.Object3D, material: THREE.Material, rows: number, cols: number, pitch: [number, number], size: V3, origin: V3) {
  const keys = new THREE.InstancedMesh(box(size[0], size[1], size[2], 0.03), material, rows * cols);
  const matrix = new THREE.Matrix4();
  let i = 0;
  for (let r = 0; r < rows; r++) {
    // The bottom row holds the space bar, drawn as one wide key
    const space = r === rows - 1;
    for (let c = 0; c < cols; c++) {
      const hidden = space && c > 3 && c < 9 && c !== 6;
      const wide = space && c === 6 ? 5 : 1;
      matrix.makeScale(hidden ? 0 : wide, hidden ? 0 : 1, hidden ? 0 : 1);
      matrix.setPosition(origin[0] + c * pitch[0], origin[1], origin[2] + r * pitch[1]);
      keys.setMatrixAt(i++, matrix);
    }
  }
  keys.castShadow = true;
  keys.receiveShadow = true;
  parent.add(keys);
}

function addKeyboard(scene: THREE.Object3D, m: Materials) {
  const g = group(scene, [-4.75, 0.05, -1.75], [0.07, 0.03, 0]);
  add(g, box(3.4, 0.24, 1.4, 0.06), m.black, [0, 0.14, 0]);
  addKeys(g, m.key, 6, 15, [0.217, 0.215], [0.19, 0.13, 0.185], [-1.52, 0.31, -0.54]);
  add(g, box(3.4, 0.2, 0.72, 0.08), m.rest, [0, 0.08, 1.1]);
}

function addLaptop(scene: THREE.Object3D, m: Materials) {
  const g = group(scene, [-1.05, 0.05, -1.65]);
  add(g, box(3.06, 0.11, 2.12, 0.05), m.steel, [0, 0.06, 0]);
  addKeys(g, m.rubber, 6, 14, [0.195, 0.165], [0.17, 0.02, 0.14], [-1.27, 0.12, -0.8]);
  add(g, box(1.1, 0.012, 0.66, 0.005), m.matte, [0, 0.117, 0.62]);
  const lid = group(g, [0, 0.1, -1.05], [-0.2, 0, 0]);
  add(lid, box(3.06, 2.06, 0.07, 0.03), m.black, [0, 1.03, 0]);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.92, 1.89), screenMaterial(createLaptopTexture(), 0.72));
  panel.position.set(0, 1.05, 0.038);
  lid.add(panel);

  const light = new THREE.RectAreaLight("#dfe9ff", 1.4, 2.9, 1.9);
  light.position.set(-1.05, 1.2, -2.7);
  light.lookAt(-1.05, 0, 3);
  scene.add(light);
}

function addMouse(scene: THREE.Object3D, m: Materials) {
  const g = group(scene, [1.85, 0.05, -1.3], [0, 0.12, 0]);
  const shell = new THREE.SphereGeometry(1, 36, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = shell.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // Pinch the waist and keep the hump toward the palm
    const z = p.getZ(i);
    p.setX(i, p.getX(i) * (0.86 + 0.14 * Math.abs(z)));
    p.setY(i, p.getY(i) * (1 + 0.16 * z));
  }
  shell.computeVertexNormals();
  add(g, shell, m.white, [0, 0, 0], [0, 0, 0], [0.34, 0.38, 0.62]);
  add(g, cyl(0.09, 0.09, 0.06, 18), m.rubber, [0, 0.27, -0.33], [0, 0, Math.PI / 2]);
  add(g, box(0.012, 0.02, 0.5, 0.004), m.matte, [0, 0.31, -0.3], [-0.42, 0, 0]);
  add(g, box(0.05, 0.07, 0.3, 0.02), m.matte, [-0.31, 0.16, -0.05]);
}

function addMicrophone(scene: THREE.Object3D, m: Materials) {
  // Weighted base and pole, then a boom that reaches over the monitor
  add(scene, box(0.7, 0.4, 0.7, 0.06), m.black, [-3.9, 0.2, -4.6]);
  rod(scene, [-3.9, 0.3, -4.6], [-3.9, 5.4, -4.8], 0.09, m.black);
  rod(scene, [-3.9, 5.4, -4.8], [-3.05, 9.1, -4.1], 0.1, m.black);
  rod(scene, [-3.75, 5.5, -4.8], [-2.95, 8.9, -4.1], 0.035, m.steel);

  const g = group(scene, [-2.6, 7.95, -3.1], [0.12, 0, 0.09]);
  add(g, cyl(0.3, 0.3, 1.9, 36), m.matte);
  add(g, cyl(0.305, 0.305, 0.7, 36), m.steel, [0, -0.62, 0]);
  add(g, new THREE.SphereGeometry(0.3, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m.steel, [0, -0.95, 0], [0, 0, 0], [1, 0.35, 1]);
  add(g, cyl(0.306, 0.306, 0.03, 36), m.silver, [0, -0.25, 0]);
  // Shock mount
  for (const y of [0.35, 0.95]) add(g, new THREE.TorusGeometry(0.5, 0.035, 10, 36), m.black, [0, y, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const b = a + 0.4;
    rod(g, [Math.cos(a) * 0.5, 0.35, Math.sin(a) * 0.5], [Math.cos(b) * 0.3, 0.65, Math.sin(b) * 0.3], 0.014, m.rubber);
    rod(g, [Math.cos(a) * 0.5, 0.95, Math.sin(a) * 0.5], [Math.cos(b) * 0.3, 0.65, Math.sin(b) * 0.3], 0.014, m.rubber);
  }
  rod(scene, [-3.05, 9.1, -4.1], [-2.7, 8.9, -3.55], 0.08, m.black);
  add(scene, cable([[-2.7, 9, -3.2], [-3.1, 9.5, -3.7], [-3.4, 8, -4.3], [-3.9, 5.2, -4.6]], 0.03), m.rubber);
}

function addController(scene: THREE.Object3D, m: Materials) {
  add(scene, box(0.9, 0.12, 0.7, 0.05), m.black, [-3.05, 0.06, -4]);
  rod(scene, [-3.05, 0.1, -4.1], [-3.05, 0.6, -4.1], 0.09, m.black);
  const g = group(scene, [-3.05, 0.85, -3.95], [1.1, 0, 0]);
  add(g, new THREE.SphereGeometry(1, 28, 18), m.matte, [0, 0, 0], [0, 0, 0], [0.62, 0.17, 0.36]);
  for (const s of [-1, 1]) {
    add(g, new THREE.SphereGeometry(1, 20, 16), m.matte, [s * 0.52, 0, 0.26], [0, s * 0.42, 0], [0.22, 0.17, 0.48]);
    add(g, cyl(0.1, 0.08, 0.1, 18), m.rubber, [s * 0.3 - 0.08, 0.2, s * 0.09]);
  }
  add(g, cyl(0.05, 0.05, 0.03, 16), m.glowWhite, [0, 0.17, -0.12]);
}

function addDiorama(scene: THREE.Object3D, m: Materials) {
  const g = group(scene, [2.35, 0, -4.2], [0, -0.15, 0]);
  add(g, box(2.5, 0.12, 1.3, 0.05), m.clear, [0, 0.06, 0]);
  const rand = seeded(17);
  for (let i = 0; i < 13; i++) {
    const s = 0.16 + rand() * 0.3;
    const x = -1 + rand() * 2;
    add(g, new THREE.IcosahedronGeometry(s, 0), m.rock, [x, 0.14 + s * 0.45 + (x < -0.2 ? 0.16 : 0), -0.35 + rand() * 0.6], [rand() * 3, rand() * 3, 0]);
  }
  // Caped swordsman on the left rock
  const hero = group(g, [-0.62, 0.72, 0.05], [0, 0.35, 0.06]);
  add(hero, box(0.24, 0.32, 0.17, 0.05), m.armorDark, [0, 0.35, 0]);
  add(hero, new THREE.SphereGeometry(0.13, 18, 14), m.silver, [0, 0.64, 0]);
  add(hero, new THREE.ConeGeometry(0.3, 0.72, 14, 1, false), m.red, [-0.08, 0.3, -0.14], [0.22, 0, 0.12], [1, 1, 0.45]);
  rod(hero, [-0.08, 0.2, 0], [-0.17, -0.18, 0.05], 0.055, m.armorDark);
  rod(hero, [0.08, 0.2, 0], [0.17, -0.16, 0.08], 0.055, m.armorDark);
  rod(hero, [0.12, 0.46, 0.04], [0.33, 0.58, 0.14], 0.04, m.armor);
  add(hero, box(0.055, 0.8, 0.02, 0.008), m.glowGreen, [0.52, 0.92, 0.17], [0, 0, -0.5]);
  // Spire on the right
  add(g, new THREE.ConeGeometry(0.24, 1.35, 4), m.crystal, [0.72, 0.85, -0.05], [0, 0.4, -0.07]);
  add(g, new THREE.ConeGeometry(0.17, 0.8, 4), m.crystal, [0.42, 0.55, 0.05], [0, 0.9, 0.25]);
  add(g, new THREE.ConeGeometry(0.15, 0.7, 4), m.crystal, [1, 0.5, 0.05], [0, 0.2, -0.3]);
}

function addPlant(scene: THREE.Object3D, m: Materials) {
  const g = group(scene, [4.45, 0, -4]);
  add(g, cyl(0.3, 0.23, 0.56, 30), m.white, [0, 0.28, 0]);
  add(g, cyl(0.27, 0.27, 0.02, 24), m.rubber, [0, 0.56, 0]);
  const leaf = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const holder = group(g, [0, 0.58, 0], [0, i * 2.4, 0]);
    add(holder, leaf, m.leaf, [0, 0.12 + (1 - t) * 0.2, 0.08 + t * 0.2], [0.35 + t * 0.75, 0, 0], [0.065, 0.2, 0.035]);
  }
}

function addTower(scene: THREE.Object3D, m: Materials, fans: THREE.Object3D[]) {
  const g = group(scene, [6.6, 0, -3.5]);
  const W = 2.3;
  const H = 4.8;
  const D = 4.7;
  // Shell with an open left side, so the glass shows the parts inside
  add(g, box(W, 0.16, D, 0.05), m.black, [0, H, 0]);
  add(g, box(W, 0.3, D, 0.05), m.black, [0, 0.2, 0]);
  add(g, box(0.1, H, D, 0.03), m.black, [W / 2 - 0.05, H / 2, 0]);
  add(g, box(W, H, 0.1, 0.03), m.steel, [0, H / 2, -D / 2 + 0.05]);
  add(g, box(W - 0.1, H - 0.1, 0.09, 0.03), m.black, [0.03, H / 2, D / 2 - 0.05]);
  add(g, box(0.07, H - 0.1, 0.12, 0.02), m.silver, [-W / 2 + 0.03, H / 2, D / 2 - 0.05]);
  const glass = add(g, new THREE.PlaneGeometry(D - 0.15, H - 0.5), m.glass, [-W / 2, H / 2 + 0.1, 0], [0, -Math.PI / 2, 0]);
  glass.castShadow = false;

  add(g, box(0.08, 3.6, 3.4), m.steel, [W / 2 - 0.2, 2.6, -0.3]);
  add(g, box(1.3, 0.42, 2.9, 0.06), m.steel, [0.25, 1.95, 0]);
  add(g, box(0.03, 0.06, 2.3, 0.01), m.glowBlue, [-0.42, 1.98, 0.1]);
  add(g, cyl(0.42, 0.42, 0.3, 28), m.black, [0.55, 3.25, -0.6], [0, 0, Math.PI / 2]);
  add(g, new THREE.TorusGeometry(0.4, 0.025, 8, 36), m.glowBlue, [0.38, 3.25, -0.6], [0, Math.PI / 2, 0]);

  const blade = new THREE.BoxGeometry(0.17, 0.5, 0.02);
  for (let i = 0; i < 3; i++) {
    const fan = group(g, [0.1, 1.25 + i * 1.3, D / 2 - 0.35]);
    add(fan, new THREE.TorusGeometry(0.55, 0.03, 8, 40), m.glowBlue);
    const rotor = group(fan, [0, 0, 0]);
    add(rotor, cyl(0.15, 0.15, 0.12, 18), m.black, [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (let b = 0; b < 7; b++) {
      const arm = group(rotor, [0, 0, 0], [0, 0, (b / 7) * Math.PI * 2]);
      add(arm, blade, m.steel, [0, 0.3, 0], [0, 0.5, 0]);
    }
    fans.push(rotor);
  }
  const inside = new THREE.PointLight("#5b93ff", 60, 8, 1.4);
  inside.position.set(-0.2, 3.9, 1.3);
  g.add(inside);

  add(scene, cable([[5.2, 0.05, -4.6], [4.9, 0.9, -5], [5.3, 1.8, -5.6], [5.7, 1.4, -5.9]], 0.05), m.rubber);
  add(scene, cable([[4.1, 0.05, -5], [4.7, 0.4, -5.3], [5.2, 1.3, -5.9]], 0.04), m.rubber);
}

function addPhone(scene: THREE.Object3D, m: Materials) {
  const g = group(scene, [6.05, 0.06, -0.62], [-0.16, -0.12, 0]);
  add(g, box(0.8, 1.62, 0.08, 0.04), m.black, [0, 0.88, 0]);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.73, 1.54), screenMaterial(createPhoneTexture(), 0.95));
  panel.position.set(0, 0.88, 0.042);
  g.add(panel);
  add(g, box(0.7, 0.1, 0.6, 0.04), m.silver, [0, 0.03, 0.02], [0.16, 0, 0]);
  add(scene, new THREE.SphereGeometry(0.05, 12, 10), m.glowWhite, [6.85, 0.4, -1.02]);
  add(scene, cyl(0.42, 0.42, 0.07, 36), m.silver, [7.35, 0.035, -0.75]);
}

/** Winged model kit, mid-flight on a clear stand above the PC. */
function addModelKit(scene: THREE.Object3D, m: Materials) {
  const stand = group(scene, [6.4, 4.88, -2.7]);
  add(stand, box(1.7, 0.09, 1.2, 0.04), m.clear, [0, 0.05, 0]);
  rod(stand, [0, 0.08, -0.1], [-0.12, 0.8, -0.2], 0.075, m.clear);
  rod(stand, [-0.12, 0.8, -0.2], [0.05, 1.5, -0.12], 0.07, m.clear);

  const g = group(stand, [0.08, 1.75, 0], [0.2, -0.45, -0.22], 0.98);
  // Torso and head
  add(g, box(0.46, 0.36, 0.34, 0.05), m.armorBlue, [0, 0.18, 0]);
  add(g, box(0.2, 0.2, 0.12, 0.03), m.red, [0, 0.08, 0.17]);
  for (const s of [-1, 1]) add(g, box(0.13, 0.09, 0.05, 0.015), m.gold, [s * 0.13, 0.22, 0.18]);
  add(g, box(0.27, 0.2, 0.24, 0.04), m.armor, [0, -0.1, 0]);
  add(g, box(0.17, 0.18, 0.19, 0.04), m.armor, [0, 0.48, 0.03]);
  add(g, box(0.13, 0.035, 0.02, 0.008), m.glowGreen, [0, 0.49, 0.128]);
  for (const s of [-1, 1]) add(g, box(0.032, 0.3, 0.018, 0.006), m.gold, [s * 0.09, 0.66, 0.1], [0, 0, -s * 0.72]);

  for (const s of [-1, 1]) {
    // Arms
    add(g, box(0.24, 0.24, 0.28, 0.05), m.armor, [s * 0.38, 0.26, 0]);
    const reach: V3 = s > 0 ? [0.92, 0.52, 0.34] : [-0.72, -0.12, 0.26];
    rod(g, [s * 0.4, 0.2, 0], reach, 0.075, m.armorDark);
    add(g, box(0.17, 0.17, 0.32, 0.04), m.armor, [reach[0] * 0.94, reach[1] * 0.92, reach[2]], [0, s * 0.8, 0]);
    // Legs, bent as if flying
    add(g, box(0.19, 0.36, 0.22, 0.05), m.armor, [s * 0.18, -0.36, s > 0 ? 0.12 : 0], [s > 0 ? -0.55 : 0.1, 0, s * 0.16]);
    add(g, box(0.21, 0.44, 0.26, 0.05), m.armor, [s * 0.25, -0.72, s > 0 ? 0.12 : -0.1], [s > 0 ? 0.55 : 0.4, 0, s * 0.12]);
    add(g, box(0.13, 0.1, 0.06, 0.02), m.armorBlue, [s * 0.23, -0.56, s > 0 ? 0.26 : 0.08]);
    add(g, box(0.17, 0.1, 0.36, 0.03), m.red, [s * 0.29, -0.98, s > 0 ? 0.02 : -0.2], [0.5, 0, 0]);

    // Wings: a fan of dark binders over white feathers
    const root = group(g, [s * 0.16, 0.3, -0.22], [0, s * 0.45, 0]);
    for (let i = 0; i < 5; i++) {
      const spread = group(root, [0, 0, -0.03 * i], [0, 0, -s * (0.35 + i * 0.36)]);
      const length = 1.7 - i * 0.17;
      const shape = new THREE.Shape();
      shape.moveTo(-0.05, 0);
      shape.lineTo(0.1, 0.1);
      shape.lineTo(0.13, length * 0.6);
      shape.lineTo(0, length);
      shape.lineTo(-0.08, length * 0.45);
      const feather = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false });
      add(spread, feather, i % 2 ? m.armor : m.armorDark, [0, 0.08, 0], [0, 0, 0], [s, 1, 1]);
    }
  }
  // Long rifle raised to the upper right
  const rifle = group(g, [0.98, 0.56, 0.42], [0, 0.35, 0.5]);
  add(rifle, box(0.6, 0.13, 0.1, 0.03), m.armorDark);
  add(rifle, cyl(0.032, 0.032, 0.9, 12), m.steel, [0.7, 0.02, 0], [0, 0, Math.PI / 2]);
  add(rifle, box(0.2, 0.06, 0.06, 0.02), m.armorBlue, [0.1, 0.1, 0]);
}

// ── Light and atmosphere ──────────────────────────────────────────────────────

function addLights(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight("#5f8cff", "#1a1020", 0.75));

  const back = new THREE.PointLight("#2f86ff", 95, 24, 1.7);
  back.position.set(-0.6, 4.4, -5.6);
  scene.add(back);

  const key = new THREE.SpotLight("#cfe0ff", 620, 40, 0.62, 0.7, 1.9);
  key.position.set(-7, 13, 9);
  key.target.position.set(1.5, 1, -3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 6;
  key.shadow.camera.far = 32;
  scene.add(key, key.target);

  // Warm rim on the PC and the model kit
  const rim = new THREE.PointLight("#ff9a3d", 38, 13, 1.7);
  rim.position.set(10, 7.5, -0.5);
  scene.add(rim);
}

function createDust() {
  const rand = seeded(5);
  const count = 90;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = -9 + rand() * 20;
    positions[i * 3 + 1] = 0.5 + rand() * 9;
    positions[i * 3 + 2] = -5 + rand() * 9;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: "#a9cbff",
      size: 0.035,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}

/** Small light room used only for reflections on glass, metal and plastic. */
function createReflections(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#070d20");
  const panel = (color: string, strength: number, size: [number, number], position: V3) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide }),
    );
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel("#3f86ff", 5, [16, 3], [0, 6, -9]);
  panel("#cfe0ff", 4, [7, 3], [-8, 7, 6]);
  panel("#ff9a4a", 4, [2, 8], [10, 3, 3]);
  panel("#2a5fd0", 2, [3, 8], [-10, 2, -3]);
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.03);
  generator.dispose();
  disposeTree(room);
  return target;
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    if ((object as THREE.InstancedMesh).isInstancedMesh) (object as THREE.InstancedMesh).dispose();
    for (const material of mesh.material ? [mesh.material].flat() : []) {
      (material as THREE.MeshBasicMaterial).map?.dispose();
      material.dispose();
    }
    if ((object as THREE.Light).isLight) (object as THREE.Light).dispose();
  });
}

// ── Assembly ──────────────────────────────────────────────────────────────────

export function buildSetup(renderer: THREE.WebGLRenderer): Setup {
  RectAreaLightUniformsLib.init();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#050a1c");
  const reflections = createReflections(renderer);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.5;

  const m = createMaterials();
  const { wall, material: wallMaterial } = createWall();
  scene.add(wall);

  const fans: THREE.Object3D[] = [];
  const mainScreen = createMainScreen();
  addDesk(scene, m);
  addMainMonitor(scene, m, mainScreen);
  addVerticalMonitor(scene, m);
  addKeyboard(scene, m);
  addLaptop(scene, m);
  addMouse(scene, m);
  addMicrophone(scene, m);
  addController(scene, m);
  addDiorama(scene, m);
  addPlant(scene, m);
  addTower(scene, m, fans);
  addPhone(scene, m);
  addModelKit(scene, m);
  addLights(scene);
  const dust = createDust();
  scene.add(dust);

  // Nothing that casts a visible shadow moves, so the shadow map is drawn once.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  return {
    scene,
    mainScreen,
    animate(time) {
      wallMaterial.uniforms.uTime.value = time;
      fans.forEach((fan, i) => (fan.rotation.z = time * (3 + i * 0.3)));
      dust.position.y = Math.sin(time * 0.12) * 0.4;
      dust.position.x = Math.sin(time * 0.07) * 0.6;
    },
    dispose() {
      disposeTree(scene);
      Object.values(m).forEach((material) => material.dispose());
      reflections.dispose();
    },
  };
}
