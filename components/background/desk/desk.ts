// components/background/desk/desk.ts
// Puts the desk together.
//
// The room was modelled and path traced ahead of time, one picture per group of
// objects. Here each picture is projected back onto plain geometry of the same
// objects, from the spot it was rendered at. Standing still, that gives the exact
// render; moving, it gives true depth for the cost of a few textures.
//
// The displays, the light of the LED strip behind the main one, the beam sword and the
// dust are drawn live. What the strip adds to each object was rendered ahead as well:
// one picture per side of the strip, which the shader colours and mixes in.

import * as THREE from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { DESK, type LayerName } from "./deskData";
import { createScreens, loadScreenFonts, type ScreenName } from "./screens";
import { createStrip } from "./strip";
import {
  dustFragment,
  dustVertex,
  glowFragment,
  glowVertex,
  plateFragment,
  plateVertex,
  screenFragment,
  screenVertex,
  wallFragment,
  wallVertex,
} from "./shaders";
import type { Shot } from "./shots";

export interface Desk {
  scene: THREE.Scene;
  /** Moves everything that is alive. `tone` is the colour of a project, for the main monitor. */
  animate(time: number, monitor: Shot["monitor"], tone: string | null, dt: number, instant: boolean): void;
  /** Sends the pictures to the graphics card, with a break after each, so that the page stays responsive. */
  upload(): Promise<void>;
  /** Paints one of the views of the main monitor ahead of time. False when all are done. */
  prepare(): boolean;
  dispose(): void;
}

type Three = readonly [number, number, number];
interface Layer {
  /** Part of the full picture that was kept: left, bottom, width, height */
  rect: readonly [number, number, number, number];
  /** Brightest light that the strip adds to it, 0 for none */
  lit: number;
  vertices: number;
  indices: number;
  low: Three;
  high: Three;
  vertexBytes: readonly [number, number];
  indexBytes: readonly [number, number];
}

/** Back to front. `push` moves a group away along the view, so whatever stands on it stays whole. */
const GROUPS: Record<LayerName, { order: number; push: number }> = {
  room: { order: 10, push: 1.012 },
  side: { order: 12, push: 1.006 }, // More floor on the right, for very wide windows
  gear: { order: 20, push: 1 },
  pc: { order: 30, push: 1.006 },
  edge: { order: 34, push: 1 },
  back: { order: 40, push: 1 },
  epyon: { order: 50, push: 1 },
  front: { order: 60, push: 1 },
  chair: { order: 70, push: 1 }, // Nearest to the viewer, with the floor on its left
};
// Each display sits on top of the group it belongs to
const SCREENS: { name: ScreenName; layer: LayerName; gain: number }[] = [
  { name: "main", layer: "gear", gain: 1 },
  { name: "code", layer: "gear", gain: 1.12 },
  { name: "phone", layer: "back", gain: 1.05 },
  { name: "design", layer: "front", gain: 1.05 },
];

async function loadBitmap(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return createImageBitmap(await response.blob(), { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" });
}

/** World position to picture coordinates, seen from where the pictures were rendered. */
function plateMatrix() {
  const eye = new THREE.PerspectiveCamera();
  eye.position.set(...DESK.eye.position);
  eye.lookAt(...DESK.eye.target);
  eye.updateMatrixWorld();
  const [left, right, bottom, top] = DESK.eye.window;
  // x / -z runs from left to right across the picture, the same for y
  const w = right - left;
  const h = top - bottom;
  const project = new THREE.Matrix4().set(1 / w, 0, left / w, 0, 0, 1 / h, bottom / h, 0, 0, 0, 1, 0, 0, 0, -1, 0);
  return project.multiply(eye.matrixWorldInverse);
}

export async function createDesk(renderer: THREE.WebGLRenderer, small: boolean): Promise<Desk> {
  const folder = small ? "/desk/small" : "/desk/large";
  const names = Object.keys(GROUPS) as LayerName[];
  const [fonts, file, base, shade, relief, wallpaper, games, pictures, lit] = await Promise.all([
    loadScreenFonts(),
    fetch("/desk/desk.bin").then((response) => response.arrayBuffer()),
    loadBitmap(`${folder}/wall.webp`),
    loadBitmap("/desk/wall-shade.webp"),
    loadBitmap(`${folder}/relief.webp`),
    loadBitmap("/desk/wallpaper.webp"),
    loadBitmap("/desk/games.webp"),
    Promise.all(names.map((name) => loadBitmap(`${folder}/${name}.webp`))),
    // A few layers are too far from the strip to catch any of its light
    Promise.all(names.map((name) => (DESK.layers[name].lit ? loadBitmap(`${folder}/${name}-lit.webp`) : null))),
    MeshoptDecoder.ready,
  ]);

  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const trash: { dispose(): void }[] = [];
  const texture = (bitmap: ImageBitmap) => {
    const map = new THREE.Texture(bitmap);
    map.flipY = false;
    map.premultiplyAlpha = true; // Already done while decoding, this covers browsers that undo it on upload
    map.colorSpace = THREE.NoColorSpace;
    map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.anisotropy = anisotropy;
    map.needsUpdate = true;
    trash.push(map);
    return map;
  };
  const keep = <T extends { dispose(): void }>(item: T) => {
    trash.push(item);
    return item;
  };

  const scene = new THREE.Scene();
  const time = { value: 0 };
  const plate = { value: plateMatrix() };
  const over = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const add = (mesh: THREE.Object3D, order: number) => {
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    scene.add(mesh);
  };

  // LED strip behind the main monitor
  const strip = createStrip();
  const stripLight = { uLeds: { value: strip.places }, uLight: { value: strip.light } };

  // Wall. Past the ends of its picture, on very wide screens, it carries on mirrored
  const wallMap = texture(base);
  wallMap.wrapS = THREE.MirroredRepeatWrapping;
  const bumps = texture(relief);
  bumps.wrapS = bumps.wrapT = THREE.RepeatWrapping;
  // The mesh is finest around the monitor, where the light of the strip changes fastest
  const wallMesh = keep(new THREE.PlaneGeometry(2, 2, 100, 80));
  const corner = wallMesh.attributes.position;
  for (let i = 0; i < corner.count; i++) {
    const [x, y] = [corner.getX(i), corner.getY(i)];
    corner.setXY(i, -0.7 + (70 * Math.sinh(3.2 * x)) / Math.sinh(3.2), 5 + (45 * Math.sinh(3 * y)) / Math.sinh(3));
  }
  const wall = new THREE.Mesh(
    wallMesh,
    keep(
      new THREE.ShaderMaterial({
        vertexShader: wallVertex,
        fragmentShader: wallFragment,
        depthTest: false,
        depthWrite: false,
        uniforms: { uBase: { value: wallMap }, uShade: { value: texture(shade) }, uRelief: { value: bumps }, ...stripLight },
      }),
    ),
  );
  wall.position.z = DESK.wall.z;
  add(wall, 0);

  // Objects, one group per picture
  const bytes = new Uint8Array(file);
  const maps = {} as Record<LayerName, THREE.Texture>;
  names.forEach((name, i) => {
    const layer: Layer = DESK.layers[name];
    const { order, push } = GROUPS[name];
    const vertices = new Uint8Array(layer.vertices * 8);
    MeshoptDecoder.decodeVertexBuffer(vertices, layer.vertices, 8, bytes.subarray(layer.vertexBytes[0], layer.vertexBytes[0] + layer.vertexBytes[1]));
    const indices = new Uint8Array(layer.indices * 4);
    MeshoptDecoder.decodeIndexBuffer(indices, layer.indices, 4, bytes.subarray(layer.indexBytes[0], layer.indexBytes[0] + layer.indexBytes[1]));
    const geometry = keep(new THREE.BufferGeometry());
    geometry.setAttribute("position", new THREE.BufferAttribute(new Uint16Array(vertices.buffer), 4, true));
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(indices.buffer), 1));

    maps[name] = texture(pictures[i]);
    const shared = {
      vertexShader: plateVertex,
      fragmentShader: plateFragment,
      uniforms: { uPlate: plate, uPush: { value: push }, uMap: { value: maps[name] }, uRect: { value: new THREE.Vector4(...layer.rect) } },
      side: THREE.DoubleSide,
      ...over,
    };
    // Depth first, colour second: soft edges then blend exactly once. The depth lies a hair behind the
    // surface, as some graphics chips round the two passes differently and the colour would flicker.
    const behind = { polygonOffset: true, polygonOffsetFactor: 0.5, polygonOffsetUnits: 4 };
    const depth = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({ ...shared, ...behind, colorWrite: false })));
    const added = lit[i];
    const withStrip = added && {
      defines: { LIT: "" },
      uniforms: { ...shared.uniforms, uLit: { value: texture(added) }, uReach: { value: layer.lit }, ...stripLight },
    };
    const color = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({ ...shared, ...withStrip, depthWrite: false, depthFunc: THREE.LessEqualDepth })));
    [depth, color].forEach((mesh, step) => {
      mesh.position.set(...layer.low);
      mesh.scale.set(layer.high[0] - layer.low[0], layer.high[1] - layer.low[1], layer.high[2] - layer.low[2]);
      add(mesh, order + step);
    });
  });

  // Displays
  const screens = createScreens(fonts, { image: wallpaper, width: wallpaper.width, height: wallpaper.height }, { image: games, width: games.width, height: games.height }, strip, renderer, anisotropy, small);
  const wallpaperMap = texture(wallpaper);
  for (const { name, layer, gain } of SCREENS) {
    const part = DESK.screens[name];
    const floats = ([start, length]: readonly [number, number]) => new Float32Array(file.slice(start, start + length));
    const geometry = keep(new THREE.BufferGeometry());
    geometry.setAttribute("position", new THREE.BufferAttribute(floats(part.position), 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(floats(part.uv), 2));
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(file.slice(part.index[0], part.index[0] + part.index[1])), 1));
    const material = keep(
      new THREE.ShaderMaterial({
        vertexShader: screenVertex,
        fragmentShader: screenFragment,
        side: THREE.DoubleSide,
        ...over,
        defines: name === "main" ? { MAIN: "" } : {},
        uniforms: {
          uPlate: plate,
          uMap: { value: name === "main" ? wallpaperMap : screens.textures[name] },
          uGlass: { value: maps[layer] },
          uRect: { value: new THREE.Vector4(...DESK.layers[layer].rect) },
          uGain: { value: gain },
          ...(name === "main" && { ...screens.main, uTime: time }),
        },
      }),
    );
    add(new THREE.Mesh(geometry, material), GROUPS[layer].order + 2);
  }

  // Glow around the beam sword
  const additive = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
  const glow = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(1, 1)),
    keep(
      new THREE.ShaderMaterial({
        ...additive,
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        uniforms: { uTime: time, uFrom: { value: new THREE.Vector3(...DESK.sword[0]) }, uTo: { value: new THREE.Vector3(...DESK.sword[1]) } },
      }),
    ),
  );
  add(glow, GROUPS.epyon.order + 2);

  // Dust in front of the wall
  const count = small ? 40 : 80;
  const spots = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    spots.set([-11 + Math.random() * 22, 3, -6 + Math.random() * 7], i * 3);
    seeds.set([Math.random(), Math.random(), Math.random(), Math.random() ** 2], i * 4);
  }
  const specks = keep(new THREE.BufferGeometry());
  specks.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  specks.setAttribute("seed", new THREE.BufferAttribute(seeds, 4));
  const height = { value: 1000 };
  // It floats above the monitor, in the light of the top of the strip
  const dust = { value: new THREE.Vector3() };
  const above = strip.light.slice(DESK.strip.sides[0], DESK.strip.sides[0] + DESK.strip.sides[1]);
  const points = new THREE.Points(
    specks,
    keep(new THREE.ShaderMaterial({ ...additive, vertexShader: dustVertex, fragmentShader: dustFragment, uniforms: { uTime: time, uScale: height, uColor: dust } })),
  );
  // Its size is in pixels, and behind reading pages the picture has fewer of them
  points.onBeforeRender = () => {
    height.value = (renderer.getRenderTarget()?.height ?? 1000) * 3.3;
  };
  add(points, 80);

  return {
    scene,
    animate(now, monitor, tone, dt, instant) {
      time.value = now;
      screens.update(monitor, tone, dt, instant);
      strip.update(now, screens.daylit.value, dt, instant);
      dust.value.set(0, 0, 0);
      above.forEach((light) => dust.value.addScaledVector(light, 1 / above.length));
      dust.value.set(Math.sqrt(dust.value.x), Math.sqrt(dust.value.y), Math.sqrt(dust.value.z));
    },
    async upload() {
      const all = [...trash.filter((item): item is THREE.Texture => item instanceof THREE.Texture), ...Object.values(screens.textures), screens.main.uIdle.value];
      for (const map of all) {
        renderer.initTexture(map);
        await new Promise((done) => setTimeout(done));
      }
    },
    prepare: screens.prepare,
    dispose() {
      screens.dispose();
      trash.forEach((item) => item.dispose());
    },
  };
}
