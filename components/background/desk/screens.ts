// components/background/desk/screens.ts
// The four live displays.
//
// The main monitor reacts to the menu: clock and wallpaper by default, the project
// list while PROJECTS is highlighted, the profile for CAREER, a quote for ABOUT. The
// About page puts this very site on it, above the laptop with its design. On the
// Projects page it takes on the colour of the project being looked at.
// The LED strip behind it is shown a small copy of every new picture.
//
// Nothing on the main monitor is painted while it moves: every view is painted once, ahead
// of time, and the graphics card slides and fades it (MAIN in shaders.ts). The small copy
// for the strip is put together from small pictures that are kept in plain memory.
// The temperature display drifts by a degree or two, like the real one.

import * as THREE from "three";
import { siteStory } from "@/lib/about";
import { experiences, flagships, identity, projects } from "@/lib/data";
import { paintBackdrop, paintCode, paintDesign, paintIdle, paintMenuBar, paintTemps, paintView, SLIDE, STRIPS, type Ctx, type Fonts, type MainView, type Temps, type Wallpaper } from "./paintScreens";
import { STRIP_COUNT } from "./shaders";
import type { Shot } from "./shots";
import { GLANCE, type Strip } from "./strip";

export type ScreenName = "main" | "code" | "design" | "phone";

const SIZES: Record<ScreenName, [number, number]> = {
  main: [2048, 1152],
  code: [1080, 1912],
  design: [1512, 981],
  phone: [360, 800],
};
/** Soft light behind a view. It has no detail, so a small picture does. */
const BACKDROP = [512, 288] as const;
const VIEWS: MainView[] = ["projects", "career", "about", "site"];

function family(variable: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || "sans-serif";
}

/** The canvases draw text, so the site's fonts have to be there first. */
export async function loadScreenFonts(): Promise<Fonts> {
  const fonts = { display: family("--font-rajdhani"), body: family("--font-dm-sans") };
  const wanted = [`600 40px ${fonts.display}`, `italic 600 40px ${fonts.display}`, `italic 700 40px ${fonts.display}`, `500 40px ${fonts.body}`, `600 40px ${fonts.body}`];
  await Promise.all(wanted.map((font) => document.fonts.load(font).catch(() => [])));
  return fonts;
}

/** Moves a value towards a goal by at most `step`. */
function approach(value: number, goal: number, step: number) {
  return goal > value ? Math.min(goal, value + step) : Math.max(goal, value - step);
}

export interface Screens {
  textures: Record<Exclude<ScreenName, "main">, THREE.CanvasTexture>;
  /** What the shader of the main monitor needs, besides its wallpaper */
  main: Record<string, THREE.IUniform>;
  /** How much of the wandering morning light the main monitor shows: all of it on the wallpaper, none on a page */
  daylit: { value: number };
  /** Advances the displays. */
  update(monitor: Shot["monitor"], tone: string | null, dt: number, instant: boolean): void;
  /** Paints the views that the visitor has not asked for yet, one per call. False when none is left. */
  prepare(): boolean;
  dispose(): void;
}

/** "#rrggbb" to numbers */
const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** Hue of the tone, light and dark of the picture. The same as colorize() in the shader. */
function colorize(data: Uint8ClampedArray, tone: number[], amount: number) {
  const light = (r: number, g: number, b: number) => 0.3 * r + 0.59 * g + 0.11 * b;
  const own = light(tone[0], tone[1], tone[2]);
  for (let at = 0; at < data.length; at += 4) {
    const l = light(data[at], data[at + 1], data[at + 2]);
    const low = l + Math.min(...tone) - own;
    const high = l + Math.max(...tone) - own;
    for (let c = 0; c < 3; c++) {
      let value = tone[c] + l - own;
      if (low < 0) value = l + ((value - l) * l) / (l - low);
      if (high > 255) value = l + ((value - l) * (255 - l)) / (high - l);
      data[at + c] += (value - data[at + c]) * amount;
    }
  }
}

/** Lays one small picture over another. */
function lay(data: Uint8ClampedArray, over: Uint8ClampedArray, amount: number) {
  for (let at = 0; at < data.length; at += 4) {
    const cover = (over[at + 3] / 255) * amount;
    if (cover > 0) for (let c = 0; c < 3; c++) data[at + c] += (over[at + c] - data[at + c]) * cover;
  }
}

/** A picture made smaller in halves, so that no detail is skipped. */
function shrink(picture: Wallpaper, width: number, height: number): Wallpaper {
  let { image, width: w, height: h } = picture;
  while (w > width) {
    w = Math.max(width, Math.round(w / 2));
    h = Math.max(height, Math.round(h / 2));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(image, 0, 0, w, h);
    image = canvas;
  }
  return { image, width: w, height: h };
}

export function createScreens(fonts: Fonts, wallpaper: Wallpaper, strip: Strip, renderer: THREE.WebGLRenderer, anisotropy: number, small: boolean): Screens {
  const scale = small ? 0.6 : 1;
  const make = ([width, height]: readonly [number, number]) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.NoColorSpace;
    texture.premultiplyAlpha = true;
    texture.anisotropy = anisotropy;
    return { ctx: canvas.getContext("2d") as Ctx, w: canvas.width, h: canvas.height, texture };
  };
  const idle = make(SIZES.main);
  const code = make(SIZES.code);
  const design = make(SIZES.design);
  const phone = make(SIZES.phone);
  paintCode(code.ctx, code.w, code.h, fonts);

  // The strip needs colours, not detail, and reading a picture back is slow. So every part
  // of the picture is painted a second time, very small, and read once.
  const glance = document.createElement("canvas");
  glance.width = GLANCE.width;
  glance.height = GLANCE.height;
  const glanceCtx = glance.getContext("2d", { willReadFrequently: true }) as Ctx;
  const glimpse = (paint: (ctx: Ctx, w: number, h: number) => void) => {
    glanceCtx.clearRect(0, 0, GLANCE.width, GLANCE.height);
    paint(glanceCtx, GLANCE.width, GLANCE.height);
    return glanceCtx.getImageData(0, 0, GLANCE.width, GLANCE.height).data;
  };
  const smallWall = glimpse((ctx, w, h) => ctx.drawImage(shrink(wallpaper, w, h).image, 0, 0, w, h));
  let smallIdle = smallWall;
  const mixed = new Uint8ClampedArray(smallWall.length);

  const content = {
    // The games lead here too. The monitor has room for twelve.
    projects: [...flagships, ...projects.filter((project) => !project.flagship)].map((project) => ({ name: project.nameUpper, category: project.category, color: project.color })),
    name: identity.name,
    job: experiences[0].role,
    company: `${experiences[0].company}, ${experiences[0].type}`,
    quote: siteStory.quote,
  };
  let view: MainView = "projects";
  let amount = 0;
  let quiet = 0;
  let toned = 0;
  let wash = [0, 0, 0];
  let minute = 0;
  const daylit = { value: 1 };
  let sinceTemps = 0;
  const temps: Temps = { cpuLoad: 14, gpuLoad: 3, clock: 1950, cpuTemp: 48, gpuTemp: 36, fps: 240, time: "" };

  const thisMinute = () => Math.floor(Date.now() / 60000);

  function clock() {
    const now = new Date();
    return {
      time: now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, ""),
      date: now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }),
    };
  }

  const main = {
    uTone: { value: new THREE.Vector3() },
    uToned: { value: 0 },
    uIdle: { value: idle.texture },
    uIdling: { value: 1 },
    uBack: { value: null as THREE.Texture | null },
    uView: { value: null as THREE.Texture | null },
    uShown: { value: 0 },
    uSlide: { value: 0 },
    uStrips: { value: Array.from({ length: STRIP_COUNT }, () => new THREE.Vector3()) },
    uDaylit: daylit,
  };

  interface Painted {
    back: THREE.Texture;
    view: THREE.Texture;
    small: Uint8ClampedArray;
  }
  const painted: Partial<Record<MainView, Painted>> = {};

  /** A view, painted the first time it is asked for. */
  function getView(name: MainView): Painted {
    const known = painted[name];
    if (known) return known;
    const back = make(BACKDROP);
    paintBackdrop(back.ctx, back.w, back.h, name, content);
    const front = make(SIZES.main);
    paintView(front.ctx, front.w, front.h, fonts, name, content);
    for (const { texture } of [back, front]) {
      renderer.initTexture(texture);
      // The graphics card has it now, and it never changes
      texture.image.width = texture.image.height = 0;
    }
    const small = glimpse((ctx, w, h) => {
      paintBackdrop(ctx, w, h, name, content);
      paintView(ctx, w, h, fonts, name, content);
    });
    return (painted[name] = { back: back.texture, view: front.texture, small });
  }

  function drawIdle() {
    const now = clock();
    idle.ctx.clearRect(0, 0, idle.w, idle.h);
    paintIdle(idle.ctx, idle.w, idle.h, fonts, now);
    idle.texture.needsUpdate = true;
    smallIdle = glimpse((ctx, w, h) => paintIdle(ctx, w, h, fonts, now));
  }

  /** Puts the main monitor together as it is now, for the shader and for the strip. */
  function showMain() {
    const eased = 1 - Math.pow(1 - amount, 3);
    main.uTone.value.fromArray(wash).divideScalar(255);
    main.uToned.value = toned;
    main.uIdling.value = (1 - eased) * (1 - quiet);
    main.uShown.value = eased;
    main.uSlide.value = (1 - eased) * SLIDE;
    mixed.set(smallWall);
    if (toned > 0) colorize(mixed, wash, toned);
    if (main.uIdling.value > 0) lay(mixed, smallIdle, main.uIdling.value);
    if (eased > 0) {
      const { back, view: front, small } = getView(view);
      main.uBack.value = back;
      main.uView.value = front;
      main.uStrips.value.forEach((strip, i) => strip.fromArray(STRIPS[view][Math.min(i, STRIPS[view].length - 1)]));
      lay(mixed, small, eased);
    }
    strip.read(mixed);
  }

  function drawPhone() {
    temps.time = clock().time;
    paintTemps(phone.ctx, phone.w, phone.h, fonts, temps);
    phone.texture.needsUpdate = true;
  }

  minute = thisMinute();
  drawIdle();
  showMain();
  drawPhone();
  paintDesign(design.ctx, design.w, design.h, fonts, wallpaper, clock().time);

  return {
    main,
    textures: { code: code.texture, design: design.texture, phone: phone.texture },
    daylit,
    update(monitor, tone, dt, instant) {
      const wanted = monitor === "clock" || monitor === "wallpaper" ? null : monitor;
      sinceTemps += dt;
      // On the Projects page the camera looks over it
      if (sinceTemps > 1.6 && !instant && monitor !== "wallpaper") {
        sinceTemps = 0;
        const step = (value: number, low: number, high: number, by: number) =>
          Math.min(high, Math.max(low, value + Math.round((Math.random() - 0.5) * 2 * by)));
        temps.cpuLoad = step(temps.cpuLoad, 8, 22, 4);
        temps.gpuLoad = step(temps.gpuLoad, 1, 7, 2);
        temps.cpuTemp = step(temps.cpuTemp, 46, 50, 1);
        temps.gpuTemp = step(temps.gpuTemp, 35, 38, 1);
        temps.clock = step(temps.clock, 1905, 1995, 30);
        drawPhone();
      }

      let stale = false;
      const now = thisMinute();
      if (now !== minute) {
        minute = now;
        drawIdle();
        drawPhone();
        paintMenuBar(design.ctx, design.w, fonts, clock().time);
        design.texture.needsUpdate = true;
        stale = true;
      }

      const hush = monitor === "wallpaper" ? 1 : 0;
      if (quiet !== hush) {
        quiet = instant ? hush : approach(quiet, hush, dt * 2.5);
        stale = true;
      }

      // The colour of a project washes over the wallpaper, and from one project to the next
      const color = tone && monitor === "wallpaper" ? rgb(tone) : null;
      if (color && color.some((value, i) => Math.abs(value - wash[i]) > 0.5)) {
        const step = instant || toned === 0 ? 1 : 1 - Math.exp(-dt * 9);
        wash = wash.map((value, i) => value + (color[i] - value) * step);
        stale = true;
      }
      if (toned !== (color ? 1 : 0)) {
        toned = instant ? (color ? 1 : 0) : approach(toned, color ? 1 : 0, dt * 3.5);
        stale = true;
      }

      // The overlay slides out before another one slides in
      if (wanted && amount === 0) view = wanted;
      const switching = wanted !== null && wanted !== view;
      const goal = !wanted || switching ? 0 : 1;
      if (instant && wanted && (switching || amount < 1)) {
        view = wanted;
        amount = 1;
        stale = true;
      } else if (amount !== goal) {
        amount = instant ? goal : approach(amount, goal, dt * (goal ? 3.2 : 6));
        stale = true;
      }
      daylit.value = 1 - amount;
      if (stale) showMain();
    },
    prepare() {
      const next = VIEWS.find((name) => !painted[name]);
      if (next) getView(next);
      return next !== undefined;
    },
    dispose() {
      for (const screen of [idle, code, design, phone]) screen.texture.dispose();
      for (const { back, view: front } of Object.values(painted)) [back, front].forEach((texture) => texture.dispose());
    },
  };
}
