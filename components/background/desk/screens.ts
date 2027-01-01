// components/background/desk/screens.ts
// The four live displays.
//
// The main monitor reacts to the menu: clock and wallpaper by default, the project
// list while PROJECTS is highlighted, the profile for CAREER, a quote for ABOUT. The
// About page puts this very site on it, above the laptop with its design. On the
// Projects page it takes on the colour of the project being looked at.
// The LED strip behind it is shown a small copy of every new picture.
// The temperature display drifts by a degree or two, like the real one.

import * as THREE from "three";
import { siteStory } from "@/lib/about";
import { experiences, flagships, identity, projects } from "@/lib/data";
import { paintCode, paintDesign, paintMain, paintMenuBar, paintTemps, type Ctx, type Fonts, type MainView, type Temps, type Wallpaper } from "./paintScreens";
import type { Shot } from "./shots";
import { GLANCE, type Strip } from "./strip";

export type ScreenName = "main" | "code" | "design" | "phone";

const SIZES: Record<ScreenName, [number, number]> = {
  main: [2048, 1152],
  code: [1080, 1912],
  design: [1512, 981],
  phone: [540, 1200],
};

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
  textures: Record<ScreenName, THREE.CanvasTexture>;
  /** How much of the wandering morning light the main monitor shows: all of it on the wallpaper, none on a page */
  daylit: { value: number };
  /** Advances the displays. */
  update(monitor: Shot["monitor"], tone: string | null, dt: number, instant: boolean): void;
  dispose(): void;
}

/** "#rrggbb" to numbers */
const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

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

export function createScreens(fonts: Fonts, wallpaper: Wallpaper, strip: Strip, anisotropy: number, small: boolean): Screens {
  const scale = small ? 0.6 : 1;
  const make = (name: ScreenName) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(SIZES[name][0] * scale);
    canvas.height = Math.round(SIZES[name][1] * scale);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = anisotropy;
    return { ctx: canvas.getContext("2d") as Ctx, w: canvas.width, h: canvas.height, texture };
  };
  const main = make("main");
  const code = make("code");
  const design = make("design");
  const phone = make("phone");
  paintCode(code.ctx, code.w, code.h, fonts);

  // The strip needs colours, not detail, and reading a picture back from the graphics card is slow.
  // So the same picture is painted a second time, very small and in plain memory.
  const glance = document.createElement("canvas");
  glance.width = GLANCE.width;
  glance.height = GLANCE.height;
  const glanceCtx = glance.getContext("2d", { willReadFrequently: true }) as Ctx;
  const smallWallpaper = shrink(wallpaper, GLANCE.width, GLANCE.height);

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

  function drawMain() {
    const state = { view, amount, quiet, tone: `rgb(${wash.map(Math.round).join()})`, toned, ...clock() };
    paintMain(main.ctx, main.w, main.h, fonts, wallpaper, content, state);
    main.texture.needsUpdate = true;
    paintMain(glanceCtx, GLANCE.width, GLANCE.height, fonts, smallWallpaper, content, state);
    strip.read(glanceCtx.getImageData(0, 0, GLANCE.width, GLANCE.height));
  }

  function drawPhone() {
    temps.time = clock().time;
    paintTemps(phone.ctx, phone.w, phone.h, fonts, temps);
    phone.texture.needsUpdate = true;
  }

  minute = thisMinute();
  drawMain();
  drawPhone();
  paintDesign(design.ctx, design.w, design.h, fonts, wallpaper, clock().time);

  return {
    textures: { main: main.texture, code: code.texture, design: design.texture, phone: phone.texture },
    daylit,
    update(monitor, tone, dt, instant) {
      const wanted = monitor === "clock" || monitor === "wallpaper" ? null : monitor;
      sinceTemps += dt;
      if (sinceTemps > 1.6 && !instant) {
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
      if (stale) drawMain();
    },
    dispose() {
      for (const screen of [main, code, design, phone]) screen.texture.dispose();
    },
  };
}
