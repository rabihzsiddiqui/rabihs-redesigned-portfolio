// components/background/desk/strip.ts
// The LED strip behind the main monitor: up the left side, along the top, down the right side.
//
// Like the real one it follows the screen. Every group of LEDs takes the colour of the
// edge of the picture right next to it, makes it more vivid, and gets there a moment later.
// The shaders turn those colours into light on the wall and on the things around it.

import * as THREE from "three";
import { DESK } from "./deskData";

/** Size of the small copy of the screen that the colours are read from. */
export const GLANCE = { width: 128, height: 72 } as const;
/** How far in from the edge a group looks, in pixels of that copy. */
const DEPTH = { sides: 17, top: 16 };

const [LEFT, TOP, RIGHT] = DESK.strip.sides;
export const LEDS = LEFT + TOP + RIGHT;

/** Seconds until a colour has mostly caught up with the screen. */
const LAG = 0.11;

/** Display values, 0 to 255, as amounts of light. */
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
});

/** Tints of the morning light: in the mist, and where the sun comes through. */
const COOL = [0.66, 0.78, 1.12] as const;
const WARM = [1.24, 1.02, 0.82] as const;
const rgb = (tint: readonly number[]) => `vec3(${tint.map((c) => c.toFixed(2)).join(", ")})`;

/**
 * Morning light that wanders over the wallpaper. The screen draws it with this shader,
 * and `daylight` below is the same thing for the strip.
 */
export const daylightShader = /* glsl */ `
  vec3 daylight(vec2 at, float time) {
    float broad = sin(6.2832 * (at.x * 0.9 - time / 17.0) + 1.9 * sin(6.2832 * (at.y * 0.55 + time / 29.0)));
    float fine = sin(6.2832 * (at.x * 1.7 + at.y * 0.6 + time / 23.0) + 4.0);
    return mix(${rgb(COOL)}, ${rgb(WARM)}, 0.5 + 0.35 * broad + 0.15 * fine);
  }
`;

function daylight(x: number, y: number, time: number, out: number[]) {
  const turn = Math.PI * 2;
  const broad = Math.sin(turn * (x * 0.9 - time / 17) + 1.9 * Math.sin(turn * (y * 0.55 + time / 29)));
  const fine = Math.sin(turn * (x * 1.7 + y * 0.6 + time / 23) + 4);
  const warm = 0.5 + 0.35 * broad + 0.15 * fine;
  for (let c = 0; c < 3; c++) out[c] = COOL[c] + (WARM[c] - COOL[c]) * warm;
}

/** The part of the picture next to each group: left, top, right and bottom edge in pixels of the small copy. */
const AREAS = Array.from({ length: LEDS }, (_, i) => {
  const { width, height } = GLANCE;
  const band = (from: number, count: number, size: number) => [Math.round((size * from) / count), Math.round((size * (from + 1)) / count)];
  if (i < LEFT) {
    const [top, bottom] = band(LEFT - 1 - i, LEFT, height);
    return [0, top, DEPTH.sides, bottom];
  }
  if (i < LEFT + TOP) {
    const [left, right] = band(i - LEFT, TOP, width);
    return [left, 0, right, DEPTH.top];
  }
  const [top, bottom] = band(i - LEFT - TOP, RIGHT, height);
  return [width - DEPTH.sides, top, width, bottom];
});

export interface Strip {
  /** Per group: x, y and distance to the wall. */
  places: THREE.Vector3[];
  /** Per group: the light it gives off. */
  light: THREE.Vector3[];
  /** Looks at the screen: a picture of GLANCE size, four values per pixel. */
  read(picture: Uint8ClampedArray): void;
  /** Follows what it saw. `daylit` is how much of the wandering light the screen shows. */
  update(time: number, daylit: number, dt: number, instant: boolean): void;
}

export function createStrip(): Strip {
  const places = DESK.strip.leds.map((led) => new THREE.Vector3(...led));
  const light = places.map(() => new THREE.Vector3());
  const seen = new Float32Array(LEDS * 3);
  const sun = [1, 1, 1];

  return {
    places,
    light,
    read(data) {
      const { width } = GLANCE;
      AREAS.forEach(([left, top, right, bottom], i) => {
        let r = 0;
        let g = 0;
        let b = 0;
        for (let y = top; y < bottom; y++) {
          for (let at = (y * width + left) * 4, end = (y * width + right) * 4; at < end; at += 4) {
            r += LIGHT[data[at]];
            g += LIGHT[data[at + 1]];
            b += LIGHT[data[at + 2]];
          }
        }
        const pixels = (right - left) * (bottom - top);
        seen.set([r / pixels, g / pixels, b / pixels], i * 3);
      });
    },
    update(time, daylit, dt, instant) {
      const step = instant ? 1 : 1 - Math.exp(-dt / LAG);
      AREAS.forEach(([left, top, right, bottom], i) => {
        daylight((left + right) / 2 / GLANCE.width, 1 - (top + bottom) / 2 / GLANCE.height, time, sun);
        const [r, g, b] = [0, 1, 2].map((c) => seen[i * 3 + c] * (1 + (sun[c] ** 2.2 - 1) * daylit));
        // The same hue with more colour in it, and dark pictures still give a glow
        const most = Math.max(r, g, b, 1e-5);
        const pale = Math.min(r, g, b) / most;
        const vivid = Math.pow(Math.max(1 - pale, 0.02), -0.7);
        const power = 1.15 * Math.pow(most, 0.55);
        const led = (c: number) => power * Math.pow(Math.max(0, 1 - (1 - c / most) * vivid), 0.92);
        const now = light[i];
        now.set(now.x + (led(r) - now.x) * step, now.y + (led(g) - now.y) * step, now.z + (led(b) - now.z) * step);
      });
    },
  };
}
