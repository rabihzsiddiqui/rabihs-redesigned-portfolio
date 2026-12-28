// components/background/setup/screens.ts
// Canvas textures for every display on the desk.
//
// The main monitor reacts to the menu: it shows a wallpaper by default, the
// project list while PROJECTS is highlighted, and the profile while ABOUT is.

import * as THREE from "three";
import { education, identity, projects } from "@/lib/data";
import type { SceneFocus } from "@/lib/sceneFocus";

const ORANGE = "#f99e1a";

type Ctx = CanvasRenderingContext2D;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext("2d")!];
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Resolve a next/font CSS variable to a family name that canvas understands. */
function family(variable: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value || "sans-serif";
}

/** Repeatable pseudo-random numbers, so every visit draws the same scene. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// ── Main monitor ──────────────────────────────────────────────────────────────

const MAIN_W = 1536;
const MAIN_H = 874;

function ridge(ctx: Ctx, seed: number, base: number, height: number, color: string) {
  const rand = seeded(seed);
  ctx.beginPath();
  ctx.moveTo(0, MAIN_H);
  let x = 0;
  let up = true;
  while (x < MAIN_W + 200) {
    ctx.lineTo(x, base - (up ? height * (0.55 + rand() * 0.45) : height * rand() * 0.3));
    x += 60 + rand() * 130;
    up = !up;
  }
  ctx.lineTo(MAIN_W, MAIN_H);
  ctx.fillStyle = color;
  ctx.fill();
}

function paintWallpaper(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(MAIN_W, MAIN_H);
  const sky = ctx.createLinearGradient(0, 0, 0, MAIN_H);
  sky.addColorStop(0, "#16306b");
  sky.addColorStop(0.35, "#4a5f9e");
  sky.addColorStop(0.6, "#e08a4c");
  sky.addColorStop(0.8, "#ffc36b");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, MAIN_W, MAIN_H);

  const sun = ctx.createRadialGradient(1040, 500, 20, 1040, 500, 460);
  sun.addColorStop(0, "rgba(255,244,214,1)");
  sun.addColorStop(0.16, "rgba(255,232,180,0.95)");
  sun.addColorStop(0.2, "rgba(255,205,130,0.45)");
  sun.addColorStop(1, "rgba(255,170,80,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, MAIN_W, MAIN_H);

  // Long, thin clouds
  const rand = seeded(12);
  for (let i = 0; i < 16; i++) {
    const w = 160 + rand() * 420;
    ctx.fillStyle = `rgba(255,${200 + Math.round(rand() * 40)},190,${0.08 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(rand() * MAIN_W, 110 + rand() * 330, w / 2, 3 + rand() * 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ridge(ctx, 7, 640, 190, "#a8685f");
  ridge(ctx, 21, 700, 170, "#6b4a68");

  // Skyline
  const city = seeded(33);
  for (let x = -20; x < MAIN_W; ) {
    const w = 22 + city() * 58;
    const h = 60 + Math.pow(city(), 3) * 330;
    ctx.fillStyle = "#2f3260";
    ctx.beginPath();
    ctx.moveTo(x, MAIN_H);
    ctx.lineTo(x, 760 - h);
    ctx.lineTo(x + w, 760 - h - (city() > 0.5 ? w * 0.5 : 0));
    ctx.lineTo(x + w, MAIN_H);
    ctx.fill();
    ctx.fillStyle = "rgba(255,205,120,0.75)";
    for (let y = 772 - h; y < 760; y += 13) {
      if (city() > 0.62) ctx.fillRect(x + 6 + city() * (w - 16), y, 5, 3);
    }
    x += w + 2;
  }
  ridge(ctx, 5, 850, 90, "#141a3c");
  return canvas;
}

export interface MainScreen {
  texture: THREE.CanvasTexture;
  /** Eases toward the requested view. Returns true while still changing. */
  update(focus: SceneFocus, dt: number, instant: boolean): boolean;
}

export function createMainScreen(): MainScreen {
  const wallpaper = paintWallpaper();
  const [canvas, ctx] = makeCanvas(MAIN_W, MAIN_H);
  const texture = toTexture(canvas);
  const display = family("--font-barlow-condensed");
  let shown: Exclude<SceneFocus, null> = "projects";
  let amount = 0;

  function label(text: string, x: number, y: number, size: number, color: string) {
    ctx.font = `italic 700 ${size}px ${display}`;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function paint() {
    ctx.globalAlpha = 1;
    ctx.drawImage(wallpaper, 0, 0);
    if (amount <= 0) {
      texture.needsUpdate = true;
      return;
    }
    const eased = 1 - Math.pow(1 - amount, 3);
    const slide = (1 - eased) * 70;
    ctx.globalAlpha = eased;
    ctx.fillStyle = "rgba(18,30,66,0.86)";
    ctx.fillRect(0, 0, MAIN_W, MAIN_H);

    if (shown === "projects") {
      label("PROJECTS", 76 - slide, 138, 104, "#ffffff");
      ctx.fillStyle = ORANGE;
      ctx.fillRect(80 - slide, 162, 120, 9);
      const cols = 4;
      const w = 332;
      const h = 182;
      projects.slice(0, 12).forEach((project, i) => {
        const x = 80 + (i % cols) * (w + 16) + slide * (1 + (i % cols) * 0.5);
        const y = 214 + Math.floor(i / cols) * (h + 16);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = project.color;
        ctx.fillRect(x, y + h - 9, w, 9);
        const name = project.nameUpper;
        ctx.font = `italic 700 46px ${display}`;
        const size = Math.min(46, (46 * (w - 44)) / ctx.measureText(name).width);
        label(name, x + 22, y + 104, size, "#ffffff");
      });
    } else {
      label(identity.name.toUpperCase(), 100 - slide, 360, 176, "#ffffff");
      ctx.fillStyle = ORANGE;
      ctx.fillRect(106 - slide, 396, 170, 12);
      label(education.degree.toUpperCase(), 104 + slide, 492, 74, "#cfe2ff");
      label(education.school.toUpperCase(), 104 + slide, 566, 52, "#9fbdf0");
    }
    ctx.globalAlpha = 1;
    texture.needsUpdate = true;
  }

  paint();

  return {
    texture,
    update(focus, dt, instant) {
      const switching = focus !== null && focus !== shown && amount > 0;
      const goal = focus === null || switching ? 0 : 1;
      if (focus !== null && amount === 0) shown = focus;
      if (amount === goal && !switching) return false;
      const step = instant ? 1 : dt * (goal ? 3.2 : 6);
      amount = goal > amount ? Math.min(goal, amount + step) : Math.max(goal, amount - step);
      if (instant && switching) {
        shown = focus;
        amount = 1;
      }
      paint();
      return true;
    },
  };
}

// ── Vertical monitor: code editor ─────────────────────────────────────────────

export function createCodeTexture() {
  const [canvas, ctx] = makeCanvas(640, 1106);
  ctx.fillStyle = "#101a36";
  ctx.fillRect(0, 0, 640, 1106);
  ctx.fillStyle = "#1a2750";
  ctx.fillRect(0, 0, 640, 44);
  ctx.fillStyle = ORANGE;
  ctx.fillRect(0, 40, 150, 4);
  ctx.fillStyle = "#c9d6f5";
  ctx.fillRect(24, 17, 92, 9);
  ctx.fillStyle = "#5c71a8";
  ctx.fillRect(176, 17, 74, 9);

  const rand = seeded(91);
  const palette = ["#7fb4ff", "#c9d6f5", "#f9b04a", "#8fe0c8", "#c9d6f5", "#9aa9d4"];
  let indent = 0;
  for (let y = 70; y < 1080; y += 21) {
    ctx.fillStyle = "#3c4d80";
    ctx.fillRect(18, y, 16, 7);
    if (rand() < 0.13) continue;
    indent = Math.max(0, Math.min(4, indent + Math.round((rand() - 0.48) * 2.4)));
    let x = 58 + indent * 28;
    const tokens = 1 + Math.floor(rand() * 5);
    for (let i = 0; i < tokens && x < 560; i++) {
      const w = 18 + rand() * 88;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.globalAlpha = 0.88;
      ctx.fillRect(x, y, w, 9);
      x += w + 10;
    }
    ctx.globalAlpha = 1;
  }
  return toTexture(canvas);
}

// ── Laptop: interface wireframes ──────────────────────────────────────────────

export function createLaptopTexture() {
  const [canvas, ctx] = makeCanvas(896, 580);
  ctx.fillStyle = "#e8edf6";
  ctx.fillRect(0, 0, 896, 580);
  ctx.fillStyle = "#26345f";
  ctx.fillRect(0, 0, 896, 34);
  ctx.fillStyle = "#cfd8ea";
  ctx.fillRect(0, 34, 150, 546);
  ctx.fillStyle = "#9fb0d0";
  for (let i = 0; i < 12; i++) ctx.fillRect(20 + (i % 3) * 12, 62 + i * 30, 86 - (i % 3) * 18, 8);

  const frame = (x: number, y: number, w: number, h: number, accent: string) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, w, h * 0.34);
    ctx.fillStyle = "#c3cde2";
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 14, y + h * 0.44 + i * h * 0.11, w * (0.8 - i * 0.12), 8);
    ctx.fillStyle = "#26345f";
    ctx.fillRect(x + 14, y + h * 0.87, w * 0.4, h * 0.07);
  };
  frame(200, 90, 150, 300, "#4a7fd6");
  frame(384, 90, 150, 300, ORANGE);
  frame(568, 90, 280, 200, "#5c71a8");
  frame(568, 320, 280, 200, "#35b0a0");
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 3;
  ctx.strokeRect(378, 84, 162, 312);
  return toTexture(canvas);
}

// ── Phone: hardware monitor ───────────────────────────────────────────────────

export function createPhoneTexture() {
  const [canvas, ctx] = makeCanvas(256, 540);
  const display = family("--font-barlow-condensed");
  ctx.fillStyle = "#070b18";
  ctx.fillRect(0, 0, 256, 540);
  ctx.textAlign = "center";
  const rows: [string, string, number, string][] = [
    ["CPU", "48°C", 0.48, ORANGE],
    ["GPU", "36°C", 0.36, "#5fa8ff"],
  ];
  rows.forEach(([name, value, amount, color], i) => {
    const y = 150 + i * 176;
    ctx.lineWidth = 12;
    ctx.strokeStyle = "#1c2748";
    ctx.beginPath();
    ctx.arc(128, y, 64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(128, y, 64, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * amount);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 42px ${display}`;
    ctx.fillText(value, 128, y + 10);
    ctx.fillStyle = "#8fa3d6";
    ctx.font = `600 22px ${display}`;
    ctx.fillText(name, 128, y + 36);
  });
  return toTexture(canvas);
}
