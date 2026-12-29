// components/background/desk/desk.ts
// Puts the desk together.
//
// The room was modelled and path traced ahead of time, one picture per group of
// objects. Here each picture is projected back onto plain geometry of the same
// objects, from the spot it was rendered at. Standing still, that gives the exact
// render; moving, it gives true depth for the cost of a few textures.
//
// The wall light, the displays, the beam sword and the dust are drawn live.

import * as THREE from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { DESK, type LayerName } from "./deskData";
import { createScreens, loadScreenFonts, type ScreenName } from "./screens";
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
  /** Moves everything that is alive. */
  animate(time: number, monitor: Shot["monitor"], dt: number, instant: boolean): void;
  /** Height of the picture in pixels, for the size of the dust. */
  setHeight(pixels: number): void;
  dispose(): void;
}

type Three = readonly [number, number, number];
interface Layer {
  /** Part of the full picture that was kept: left, bottom, width, height */
  rect: readonly [number, number, number, number];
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
  const [fonts, file, base, light, wallpaper, ...pictures] = await Promise.all([
    loadScreenFonts(),
    fetch("/desk/desk.bin").then((response) => response.arrayBuffer()),
    loadBitmap(`${folder}/wall.webp`),
    loadBitmap(`${folder}/wall-light.webp`),
    loadBitmap("/desk/wallpaper.webp"),
    ...names.map((name) => loadBitmap(`${folder}/${name}.webp`)),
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

  // Wall. Past the ends of its pictures, on very wide screens, they carry on mirrored
  const wallTexture = (bitmap: ImageBitmap) => {
    const map = texture(bitmap);
    map.wrapS = THREE.MirroredRepeatWrapping;
    return map;
  };
  const [x0, x1, y0, y1] = DESK.wall.area;
  const wall = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(140, 90)),
    keep(
      new THREE.ShaderMaterial({
        vertexShader: wallVertex,
        fragmentShader: wallFragment,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uBase: { value: wallTexture(base as ImageBitmap) },
          uThrow: { value: wallTexture(light as ImageBitmap) },
          uWall: { value: new THREE.Vector4(x0, y0, x1 - x0, y1 - y0) },
          uRange: { value: new THREE.Vector2(...DESK.wall.range) },
          uLamp: { value: new THREE.Vector3(...DESK.wall.lamp) },
          uTime: time,
        },
      }),
    ),
  );
  wall.position.z = DESK.wall.z;
  add(wall, 0);

  // Objects, one group per picture
  const bytes = new Uint8Array(file as ArrayBuffer);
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

    maps[name] = texture(pictures[i] as ImageBitmap);
    const shared = {
      vertexShader: plateVertex,
      fragmentShader: plateFragment,
      uniforms: { uPlate: plate, uPush: { value: push }, uMap: { value: maps[name] }, uRect: { value: new THREE.Vector4(...layer.rect) } },
      side: THREE.DoubleSide,
      ...over,
    };
    // Depth first, colour second: soft edges then blend exactly once
    const depth = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({ ...shared, colorWrite: false })));
    const color = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({ ...shared, depthWrite: false, depthFunc: THREE.EqualDepth })));
    [depth, color].forEach((mesh, step) => {
      mesh.position.set(...layer.low);
      mesh.scale.set(layer.high[0] - layer.low[0], layer.high[1] - layer.low[1], layer.high[2] - layer.low[2]);
      add(mesh, order + step);
    });
  });

  // Displays
  const picture = wallpaper as ImageBitmap;
  const screens = createScreens(fonts as Awaited<ReturnType<typeof loadScreenFonts>>, { image: picture, width: picture.width, height: picture.height }, anisotropy, small);
  for (const { name, layer, gain } of SCREENS) {
    const part = DESK.screens[name];
    const floats = ([start, length]: readonly [number, number]) => new Float32Array((file as ArrayBuffer).slice(start, start + length));
    const geometry = keep(new THREE.BufferGeometry());
    geometry.setAttribute("position", new THREE.BufferAttribute(floats(part.position), 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(floats(part.uv), 2));
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array((file as ArrayBuffer).slice(part.index[0], part.index[0] + part.index[1])), 1));
    const material = keep(
      new THREE.ShaderMaterial({
        vertexShader: screenVertex,
        fragmentShader: screenFragment,
        side: THREE.DoubleSide,
        ...over,
        uniforms: {
          uPlate: plate,
          uMap: { value: screens.textures[name] },
          uGlass: { value: maps[layer] },
          uRect: { value: new THREE.Vector4(...DESK.layers[layer].rect) },
          uGain: { value: gain },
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
  add(
    new THREE.Points(
      specks,
      keep(new THREE.ShaderMaterial({ ...additive, vertexShader: dustVertex, fragmentShader: dustFragment, uniforms: { uTime: time, uScale: height } })),
    ),
    80,
  );

  return {
    scene,
    animate(now, monitor, dt, instant) {
      time.value = now;
      screens.update(monitor, dt, instant);
    },
    setHeight(pixels) {
      height.value = pixels * 3.3;
    },
    dispose() {
      screens.dispose();
      trash.forEach((item) => item.dispose());
    },
  };
}
