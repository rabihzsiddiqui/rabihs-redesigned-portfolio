// components/background/desk/paintScreens.ts
// Draws what every display on the desk shows. Plain canvas, no 3D in here.
//
// Each function paints a whole screen at the size it is given, so the same code
// serves the live scene and the textures used when the desk was rendered.

export type Ctx = CanvasRenderingContext2D;

export interface Fonts {
  /** Italic used across the site */
  display: string;
  body: string;
}

const MONO = '"SFMono-Regular", "Cascadia Code", Consolas, Menlo, "DejaVu Sans Mono", monospace';
const ORANGE = "#f99e1a";
/** Only for the flagship games, like --gold in globals.css */
const GOLD = "#f2c14e";

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function label(ctx: Ctx, text: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.textAlign = "left";
}

/** Parallelogram with the lean of the menu type. */
function slab(ctx: Ctx, x: number, y: number, w: number, h: number, lean: number) {
  ctx.beginPath();
  ctx.moveTo(x + lean, y);
  ctx.lineTo(x + w + lean, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}

/** Picture scaled to cover a box, like object-fit: cover. `from` is where it starts in a row of pictures. */
function cover(ctx: Ctx, image: CanvasImageSource, iw: number, ih: number, x: number, y: number, w: number, h: number, from = 0) {
  const s = Math.max(w / iw, h / ih);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(image, from + (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}

// ── Main monitor ──────────────────────────────────────────────────────────────

export interface Wallpaper {
  image: CanvasImageSource;
  width: number;
  height: number;
}

export interface MainContent {
  /** Names of the flagship games, and their key art side by side in one picture */
  games: string[];
  art: Wallpaper;
  categories: { name: string; color: string }[];
  /** Colours that the edges of the Projects view give to the LED strip, one per game */
  glows: string[];
  name: string;
  job: string;
  company: string;
  quote: readonly [string, string];
}

/** What can slide in over the wallpaper. "site" is this website, small. */
export type MainView = "projects" | "career" | "about" | "site";

export interface MainState {
  /** Which view is on screen, and how far it has slid in (0..1) */
  view: MainView;
  amount: number;
  /** 1 hides the clock and the dock, so nothing readable sits behind the text of a page */
  quiet: number;
  /** Colour washed over the wallpaper, and how strongly (0..1) */
  tone: string;
  toned: number;
  time: string;
  date: string;
}

function dockIcon(ctx: Ctx, i: number, x: number, y: number, s: number) {
  const tones = ["#f99e1a", "#4aa3ff", "#ff6f61", "#36c6a8", "#b48cff", "#ffd166", "#e9eef8"];
  const g = ctx.createLinearGradient(x, y, x, y + s);
  g.addColorStop(0, tones[i]);
  g.addColorStop(1, `${tones[i]}bb`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, s, s, s * 0.24);
  ctx.fill();
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  ctx.strokeStyle = i > 4 ? "#1b2a55" : "#ffffff";
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = s * 0.075;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const u = s * 0.22;
  ctx.beginPath();
  if (i === 0) {
    ctx.moveTo(-u, u);
    ctx.lineTo(0, -u);
    ctx.lineTo(u, u);
  } else if (i === 1) {
    ctx.arc(0, 0, u, 0, Math.PI * 2);
    ctx.moveTo(-u, 0);
    ctx.lineTo(u, 0);
  } else if (i === 2) {
    ctx.moveTo(-u * 0.6, -u);
    ctx.lineTo(u, 0);
    ctx.lineTo(-u * 0.6, u);
    ctx.closePath();
  } else if (i === 3) {
    ctx.rect(-u, -u * 0.8, u * 2, u * 1.6);
    ctx.moveTo(-u, -u * 0.1);
    ctx.lineTo(u, -u * 0.1);
  } else if (i === 4) {
    ctx.moveTo(-u * 0.4, -u * 0.8);
    ctx.lineTo(-u * 1.1, 0);
    ctx.lineTo(-u * 0.4, u * 0.8);
    ctx.moveTo(u * 0.4, -u * 0.8);
    ctx.lineTo(u * 1.1, 0);
    ctx.lineTo(u * 0.4, u * 0.8);
  } else if (i === 5) {
    for (const [dx, dy] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) ctx.rect(dx * u - u * 0.35, dy * u - u * 0.35, u * 0.7, u * 0.7);
  } else {
    ctx.moveTo(-u, -u * 0.6);
    ctx.lineTo(u, -u * 0.6);
    ctx.moveTo(-u, 0);
    ctx.lineTo(u, 0);
    ctx.moveTo(-u, u * 0.6);
    ctx.lineTo(u * 0.3, u * 0.6);
  }
  ctx.stroke();
  ctx.restore();
}

/** Clock and dock, over nothing. */
export function paintIdle(ctx: Ctx, W: number, H: number, fonts: Fonts, state: Pick<MainState, "time" | "date">) {
  const u = W / 2048;
  ctx.save();
  ctx.shadowColor = "rgba(40,16,60,0.35)";
  ctx.shadowBlur = 26 * u;
  label(ctx, state.time, W / 2, 238 * u, `600 ${178 * u}px ${fonts.display}`, "rgba(255,255,255,0.94)", "center");
  label(ctx, state.date, W / 2, 296 * u, `500 ${40 * u}px ${fonts.body}`, "rgba(255,255,255,0.86)", "center");
  ctx.restore();
  const s = 62 * u;
  const gap = 20 * u;
  const n = 7;
  const w = n * s + (n - 1) * gap + 44 * u;
  const x = (W - w) / 2;
  const y = H - s - 62 * u;
  box(ctx, x, y - 16 * u, w, s + 32 * u, 28 * u, "rgba(28,16,52,0.46)");
  for (let i = 0; i < n; i++) dockIcon(ctx, i, x + 22 * u + i * (s + gap), y, s);
}

/** The Projects page, small: the three flagship games with their key art, the categories below. */
function paintProjects(ctx: Ctx, W: number, H: number, fonts: Fonts, content: MainContent, slide: number) {
  const u = W / 2048;
  label(ctx, "PROJECTS", 104 * u - slide, 192 * u, `italic 700 ${148 * u}px ${fonts.display}`, "#ffffff");
  ctx.fillStyle = ORANGE;
  slab(ctx, 108 * u - slide, 222 * u, 172 * u, 13 * u, 4 * u);
  ctx.fill();

  const { games, categories, art } = content;
  const gap = 26 * u;
  const w = (W - 236 * u - gap * (games.length - 1)) / games.length;
  const left = (col: number) => 92 * u + col * (w + gap) + slide * (1 + col * 0.8);

  const top = 280 * u;
  const h = 610 * u;
  const lean = 56 * u;
  games.forEach((name, i) => {
    const x = left(i);
    ctx.save();
    slab(ctx, x, top, w, h, lean);
    ctx.clip();
    const part = art.width / games.length;
    cover(ctx, art.image, part, art.height, x, top, w + lean, h, i * part);
    const shade = ctx.createLinearGradient(0, top + h * 0.5, 0, top + h);
    shade.addColorStop(0, "rgba(8,14,38,0)");
    shade.addColorStop(1, "rgba(8,14,38,0.94)");
    ctx.fillStyle = shade;
    ctx.fillRect(x, top + h * 0.5, w + lean, h * 0.5);
    ctx.fillStyle = GOLD;
    ctx.fillRect(x, top + h - 13 * u, w + lean, 13 * u);
    ctx.restore();
    ctx.font = `italic 700 ${84 * u}px ${fonts.display}`;
    const size = Math.min(84 * u, (84 * u * (w - 60 * u)) / ctx.measureText(name).width);
    label(ctx, name, x + 34 * u, top + h - 44 * u, `italic 700 ${size}px ${fonts.display}`, "#ffffff");
  });

  const low = 918 * u;
  const flat = 138 * u;
  categories.forEach(({ name, color }, i) => {
    const x = left(i) - 14 * u;
    ctx.save();
    slab(ctx, x, low, w, flat, 13 * u);
    ctx.clip();
    ctx.fillStyle = "rgba(44,64,126,0.96)";
    ctx.fillRect(x, low, w + 13 * u, flat);
    ctx.fillStyle = color;
    ctx.fillRect(x, low, 26 * u, flat);
    ctx.restore();
    label(ctx, name, x + 52 * u, low + 90 * u, `italic 700 ${66 * u}px ${fonts.display}`, "#ffffff");
  });
}

function paintCareer(ctx: Ctx, W: number, H: number, fonts: Fonts, content: MainContent, slide: number) {
  const u = W / 2048;
  const [first, ...rest] = content.name.toUpperCase().split(" ");
  label(ctx, first, 150 * u - slide, 470 * u, `italic 700 ${250 * u}px ${fonts.display}`, "#ffffff");
  label(ctx, rest.join(" "), 132 * u - slide * 1.4, 680 * u, `italic 700 ${250 * u}px ${fonts.display}`, "#ffffff");
  ctx.fillStyle = ORANGE;
  slab(ctx, 140 * u - slide, 732 * u, 240 * u, 17 * u, 5 * u);
  ctx.fill();
  label(ctx, content.job.toUpperCase(), 140 * u + slide, 846 * u, `600 ${72 * u}px ${fonts.display}`, "#dbe8ff");
  label(ctx, content.company.toUpperCase(), 140 * u + slide, 918 * u, `600 ${48 * u}px ${fonts.display}`, "#a9c3f2");
}

function paintQuote(ctx: Ctx, W: number, H: number, fonts: Fonts, content: MainContent, slide: number) {
  const u = W / 2048;
  // The second line sits on a plate, like a chosen menu item
  const first = `\u201c${content.quote[0]}`;
  const second = `${content.quote[1]}\u201d`;
  const font = `italic 700 ${222 * u}px ${fonts.display}`;
  ctx.font = font;
  const wide = ctx.measureText(second).width;
  const x = 176 * u;
  label(ctx, first, x - slide, 506 * u, font, "#ffffff");
  ctx.fillStyle = ORANGE;
  slab(ctx, x - 66 * u + slide, 576 * u, wide + 96 * u, 246 * u, 52 * u);
  ctx.fill();
  label(ctx, second, x - 14 * u + slide * 1.4, 772 * u, font, "#14204a");
}

/** This site, small: the menu over the wallpaper. */
function paintSite(ctx: Ctx, W: number, H: number, fonts: Fonts, content: MainContent, slide: number) {
  const u = W / 2048;
  // Header: name of the site, name card, contact
  label(ctx, "RABIH.APP", 104 * u, 124 * u, `700 ${58 * u}px ${fonts.display}`, "#ffffff");
  box(ctx, W - 676 * u, 56 * u, 460 * u, 96 * u, 8 * u, "rgba(7,11,28,0.94)");
  box(ctx, W - 676 * u, 56 * u, 96 * u, 96 * u, 8 * u, "#1d56c9");
  label(ctx, content.name.toUpperCase(), W - 552 * u, 119 * u, `700 ${42 * u}px ${fonts.display}`, "#ffffff");
  box(ctx, W - 196 * u, 56 * u, 96 * u, 96 * u, 8 * u, "rgba(9,17,46,0.7)");
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 5 * u;
  ctx.beginPath();
  ctx.roundRect(W - 170 * u, 84 * u, 44 * u, 36 * u, 5 * u);
  ctx.moveTo(W - 168 * u, 90 * u);
  ctx.lineTo(W - 148 * u, 106 * u);
  ctx.lineTo(W - 128 * u, 90 * u);
  ctx.stroke();

  // Menu, with the first item chosen
  const big = `italic 700 ${190 * u}px ${fonts.display}`;
  const medium = `italic 700 ${138 * u}px ${fonts.display}`;
  ctx.font = big;
  const wide = ctx.measureText("PROJECTS").width;
  ctx.fillStyle = ORANGE;
  slab(ctx, 70 * u - slide, 352 * u, wide + 96 * u, 204 * u, 43 * u);
  ctx.fill();
  label(ctx, "PROJECTS", 126 * u - slide, 518 * u, big, "#14204a");
  label(ctx, "CAREER", 104 * u - slide * 1.6, 702 * u, medium, "#ffffff");
  label(ctx, "ABOUT", 100 * u - slide * 2.2, 836 * u, medium, "#ffffff");
  ["GITHUB", "LINKEDIN", "RESUME"].forEach((link, i) => {
    label(ctx, link, 104 * u - slide * 2.8, (930 + i * 58) * u, `600 ${44 * u}px ${fonts.display}`, "#e3ebfd");
  });
}

const VIEWS = { projects: paintProjects, career: paintCareer, about: paintQuote, site: paintSite };

/** What a view says, over nothing. `slide` is how far it still has to come in. */
export function paintView(ctx: Ctx, W: number, H: number, fonts: Fonts, view: MainView, content: MainContent, slide = 0) {
  VIEWS[view](ctx, W, H, fonts, content, slide);
}

/** How far a view slides in, in parts of the width of the screen */
export const SLIDE = 0.045;

/** The same slides for the graphics card, which moves a finished picture of the view in strips.
    Per strip: where it ends (0 is the top, 1 the bottom), how many slides it moves at the left
    edge, and how many more at the right edge. Keep in step with the functions above. */
export const STRIPS: Record<MainView, readonly (readonly [number, number, number])[]> = {
  projects: [[0.225, -1, 0], [1, 0.88, 2.67]],
  career: [[0.428, -1, 0], [0.615, -1.4, 0], [0.67, -1, 0], [1, 1, 0]],
  about: [[0.48, -1, 0], [1, 1, 0]],
  site: [[0.2, 0, 0], [0.49, -1, 0], [0.62, -1.6, 0], [0.74, -2.2, 0], [1, -2.8, 0]],
};

/** What a view sits on: navy, with light coming in from the edges. The LED strip behind the
    monitor takes its colours from there, so every view lights the room in its own way. */
export function paintBackdrop(ctx: Ctx, W: number, H: number, view: MainView, content: MainContent) {
  if (view === "site") {
    // Only a shade on the left, the wallpaper stays in view
    const g = ctx.createLinearGradient(0, 0, W * 0.66, 0);
    g.addColorStop(0, "rgba(9,17,46,0.92)");
    g.addColorStop(1, "rgba(9,17,46,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const base = ctx.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, "rgba(22,34,78,0.96)");
  base.addColorStop(1, "rgba(34,34,86,0.92)");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);
  // x and y in parts of the screen, reach in parts of its width
  const lamp = (x: number, y: number, reach: number, color: string, strength: number) => {
    const g = ctx.createRadialGradient(x * W, y * H, 0, x * W, y * H, reach * W);
    const alpha = (k: number) => Math.round(255 * strength * k).toString(16).padStart(2, "0");
    g.addColorStop(0, color + alpha(1));
    g.addColorStop(0.45, color + alpha(0.42));
    g.addColorStop(1, `${color}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  if (view === "projects") {
    // Every game shines out to the edge next to it, the outer categories below them too
    const { glows, categories } = content;
    glows.forEach((color, i) => lamp((i + 0.5) / glows.length, 0, 0.25, color, 0.9));
    lamp(0, 0.45, 0.2, glows[0], 0.9);
    lamp(1, 0.45, 0.2, glows[glows.length - 1], 0.9);
    lamp(0, 0.9, 0.13, categories[0].color, 0.85);
    lamp(1, 0.9, 0.13, categories[categories.length - 1].color, 0.85);
  } else if (view === "career") {
    lamp(0, 0.2, 0.62, "#0a5cff", 0.8);
    lamp(1, 0, 0.7, "#00a2ff", 0.95);
    lamp(1, 1, 0.5, "#0a5cff", 0.7);
  } else if (view === "about") {
    lamp(0, 1, 0.5, "#ff5a00", 0.75);
    lamp(1, 0, 0.72, ORANGE, 0.95);
    lamp(0.3, -0.12, 0.42, ORANGE, 0.75);
    lamp(1, 0.8, 0.4, "#ff6a00", 0.8);
  }
}

/** The whole screen at once. The site stacks the same parts on the graphics card instead (screens.ts),
    this is for the pictures that the desk is rendered with. */
export function paintMain(ctx: Ctx, W: number, H: number, fonts: Fonts, wallpaper: Wallpaper, content: MainContent, state: MainState) {
  ctx.globalAlpha = 1;
  cover(ctx, wallpaper.image, wallpaper.width, wallpaper.height, 0, 0, W, H);
  if (state.toned > 0) {
    ctx.globalAlpha = state.toned;
    ctx.globalCompositeOperation = "color"; // Hue of the tone, light and dark of the picture
    ctx.fillStyle = state.tone;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  const eased = 1 - Math.pow(1 - state.amount, 3);
  const idle = (1 - eased) * (1 - state.quiet);
  if (idle > 0) {
    ctx.globalAlpha = idle;
    paintIdle(ctx, W, H, fonts, state);
  }
  if (eased > 0) {
    ctx.globalAlpha = eased;
    paintBackdrop(ctx, W, H, state.view, content);
    paintView(ctx, W, H, fonts, state.view, content, (1 - eased) * W * SLIDE);
  }
  ctx.globalAlpha = 1;
}

// ── Vertical monitor: code editor ─────────────────────────────────────────────

const CODE = `"use client";

// components/main-menu/MainNav.tsx
// Primary navigation for the main menu.

import Link from "next/link";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { slideInItem } from "@/lib/animations";
import { setSceneFocus } from "@/lib/sceneFocus";

const NAV_ITEMS = [
  { label: "PROJECTS", href: "/projects" },
  { label: "CAREER", href: "/career" },
  { label: "ABOUT", href: "/about" },
] as const;

const containerVariants = {
  initial: {},
  animate: {
    transition: { staggerChildren: 0.07, delayChildren: 0.1 },
  },
};

export default function MainNav() {
  // Leaving the menu clears the highlight
  useEffect(() => () => setSceneFocus(null), []);

  return (
    <nav aria-label="Main navigation">
      <motion.ul
        className="menu-list"
        initial="initial"
        animate="animate"
        variants={containerVariants}
      >
        {NAV_ITEMS.map((item) => (
          <motion.li key={item.label} variants={slideInItem}>
            <Link
              href={item.href}
              prefetch
              className="menu-item"
              onMouseEnter={() => setSceneFocus(item.focus)}
              onMouseLeave={() => setSceneFocus(null)}
            >
              {item.label}
            </Link>
          </motion.li>
        ))}
      </motion.ul>
    </nav>
  );
}`;

const TOKENS =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*")|\b(import|from|const|export|default|function|return|as|null|true|false)\b|(<\/?[A-Za-z.]+|\/?>)|\b(\d[\d.]*)\b|([A-Za-z_]\w*)(?=\()|([A-Za-z-]+)(?==)|\b([A-Z_]{3,}|[A-Z]\w+)/gm;
const TINTS = ["#6b7da6", "#a5e08a", "#ff8fa3", "#6fc3ff", "#ffb55c", "#7fd8ff", "#c7a6ff", "#ffd580"];

function codeLine(ctx: Ctx, line: string, x: number, y: number, advance: number) {
  let last = 0;
  const put = (text: string, at: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillText(text, x + at * advance, y);
  };
  for (const match of line.matchAll(TOKENS)) {
    if (match.index > last) put(line.slice(last, match.index), last, "#d6e0f7");
    put(match[0], match.index, TINTS[match.slice(1).findIndex((group) => group !== undefined)]);
    last = match.index + match[0].length;
  }
  if (last < line.length) put(line.slice(last), last, "#d6e0f7");
}

export function paintCode(ctx: Ctx, W: number, H: number, fonts: Fonts) {
  const u = W / 1080;
  ctx.fillStyle = "#0f1730";
  ctx.fillRect(0, 0, W, H);
  // Title bar and tabs
  ctx.fillStyle = "#18234a";
  ctx.fillRect(0, 0, W, 112 * u);
  ["#ff6f61", "#ffd166", "#36c6a8"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc((34 + i * 30) * u, 29 * u, 9 * u, 0, Math.PI * 2);
    ctx.fill();
  });
  label(ctx, "rabih.app", W / 2, 37 * u, `500 ${23 * u}px ${fonts.body}`, "#a9b9e2", "center");
  ctx.fillStyle = "#0f1730";
  ctx.fillRect(74 * u, 58 * u, 268 * u, 54 * u);
  ctx.fillStyle = ORANGE;
  ctx.fillRect(74 * u, 58 * u, 268 * u, 4 * u);
  label(ctx, "MainNav.tsx", 104 * u, 95 * u, `500 ${24 * u}px ${fonts.body}`, "#ffffff");
  label(ctx, "sceneFocus.ts", 376 * u, 95 * u, `500 ${24 * u}px ${fonts.body}`, "#8398cc");
  label(ctx, "globals.css", 566 * u, 95 * u, `500 ${24 * u}px ${fonts.body}`, "#8398cc");
  // Activity bar
  ctx.fillStyle = "#131d3e";
  ctx.fillRect(0, 58 * u, 74 * u, H);
  ctx.lineWidth = 3.4 * u;
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = i ? "#6278b3" : "#ffffff";
    ctx.beginPath();
    const y = (150 + i * 78) * u;
    if (i === 0) {
      ctx.roundRect(25 * u, y - 14 * u, 20 * u, 26 * u, 3 * u);
      ctx.moveTo(33 * u, y + 18 * u);
      ctx.lineTo(51 * u, y + 18 * u);
      ctx.lineTo(51 * u, y - 6 * u);
    } else if (i === 1) {
      ctx.arc(35 * u, y - 2 * u, 11 * u, 0, Math.PI * 2);
      ctx.moveTo(43 * u, y + 6 * u);
      ctx.lineTo(52 * u, y + 16 * u);
    } else if (i === 2) {
      ctx.arc(28 * u, y - 10 * u, 5 * u, 0, Math.PI * 2);
      ctx.moveTo(33 * u, y + 13 * u);
      ctx.arc(28 * u, y + 13 * u, 5 * u, 0, Math.PI * 2);
      ctx.moveTo(51 * u, y - 4 * u);
      ctx.arc(46 * u, y - 4 * u, 5 * u, 0, Math.PI * 2);
      ctx.moveTo(28 * u, y - 5 * u);
      ctx.lineTo(28 * u, y + 8 * u);
    } else {
      ctx.roundRect(25 * u, y - 13 * u, 24 * u, 24 * u, (i === 3 ? 4 : 12) * u);
    }
    ctx.stroke();
  }
  ctx.fillStyle = ORANGE;
  ctx.fillRect(0, 124 * u, 4 * u, 52 * u);

  // Code
  const size = 21.5 * u;
  const lh = 28 * u;
  ctx.font = `400 ${size}px ${MONO}`;
  const advance = ctx.measureText("M").width;
  const top = 158 * u;
  const lines = CODE.split("\n");
  const current = 25;
  ctx.fillStyle = "rgba(120,150,230,0.11)";
  ctx.fillRect(74 * u, top + current * lh - 21 * u, W - 190 * u, lh);
  lines.forEach((line, i) => {
    const y = top + i * lh;
    ctx.textAlign = "right";
    ctx.fillStyle = i === current ? "#d6e0f7" : "#4a5d94";
    ctx.fillText(String(i + 1), 128 * u, y);
    ctx.textAlign = "left";
    codeLine(ctx, line, 152 * u, y, advance);
    const indent = line.length - line.trimStart().length;
    ctx.fillStyle = "rgba(110,140,210,0.16)";
    for (let k = 2; k < indent; k += 2) ctx.fillRect(152 * u + k * advance, y - 21 * u, 1.5 * u, lh);
    // Minimap
    ctx.fillStyle = "rgba(160,186,245,0.4)";
    ctx.fillRect((984 + indent * 1.5) * u, (132 + i * 5.4) * u, Math.min(line.trim().length * 1.5, 80 - indent * 1.5) * u, 2.6 * u);
  });
  ctx.fillStyle = "rgba(140,170,240,0.09)";
  ctx.fillRect(976 * u, 122 * u, 104 * u, 210 * u);

  // Terminal
  const ty = top + lines.length * lh + 14 * u;
  ctx.fillStyle = "#0b1126";
  ctx.fillRect(74 * u, ty, W, H);
  ctx.fillStyle = "#24325f";
  ctx.fillRect(74 * u, ty, W, 2 * u);
  label(ctx, "TERMINAL", 104 * u, ty + 38 * u, `600 ${21 * u}px ${fonts.body}`, "#ffffff");
  label(ctx, "PROBLEMS", 240 * u, ty + 38 * u, `600 ${21 * u}px ${fonts.body}`, "#5d72ab");
  ctx.fillStyle = ORANGE;
  ctx.fillRect(104 * u, ty + 49 * u, 104 * u, 3 * u);
  ctx.font = `400 ${size}px ${MONO}`;
  const shell: [string, string][] = [
    ["$ npm run dev", "#d6e0f7"],
    ["  ▲ Next.js 16.2.3", "#ffffff"],
    ["  - Local:   http://localhost:3000", "#a9b9e2"],
    ["  ✓ Ready in 812ms", "#a5e08a"],
  ];
  shell.forEach(([text, color], i) => {
    ctx.fillStyle = color;
    ctx.fillText(text, 104 * u, ty + (92 + i * 31) * u);
  });
  // Status bar
  ctx.fillStyle = "#2a4488";
  ctx.fillRect(0, H - 38 * u, W, 38 * u);
  label(ctx, "main", 30 * u, H - 11 * u, `500 ${20 * u}px ${fonts.body}`, "#ffffff");
  label(ctx, "Ln 26, Col 3    UTF-8    TypeScript JSX", W - 26 * u, H - 11 * u, `500 ${20 * u}px ${fonts.body}`, "#d6e0f7", "right");
}

// ── Laptop: design tool ───────────────────────────────────────────────────────

/** Height of the laptop's menu bar on a display 1512 wide */
const MENU_BAR = 38;

/** Top of a MacBook display: the menu bar, with the camera notch in the middle of it. */
export function paintMenuBar(ctx: Ctx, W: number, fonts: Fonts, time: string) {
  const u = W / 1512;
  ctx.fillStyle = "#4b61a6";
  ctx.fillRect(0, 0, W, MENU_BAR * u);
  const line = 25 * u;
  label(ctx, "Design", 26 * u, line, `700 ${17 * u}px ${fonts.body}`, "#ffffff");
  ["File", "Edit", "View", "Object", "Text", "Arrange"].reduce((x, name) => {
    label(ctx, name, x, line, `500 ${17 * u}px ${fonts.body}`, "#ffffff");
    return x + ctx.measureText(name).width + 24 * u;
  }, 112 * u);
  label(ctx, time, W - 26 * u, line, `500 ${17 * u}px ${fonts.body}`, "#ffffff", "right");
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.6 * u;
  ctx.beginPath();
  ctx.roundRect(1392 * u, 12 * u, 26 * u, 14 * u, 4 * u);
  ctx.stroke();
  box(ctx, 1395 * u, 15 * u, 17 * u, 8 * u, 2 * u, "#ffffff");
  // Notch: 3.6 by 0.65 cm on a display 29 cm wide
  const left = W / 2 - 94 * u;
  const right = W / 2 + 94 * u;
  ctx.fillStyle = "#000000";
  ctx.beginPath();
  ctx.moveTo(left - 7 * u, 0);
  ctx.quadraticCurveTo(left, 0, left, 7 * u);
  ctx.lineTo(left, 22 * u);
  ctx.quadraticCurveTo(left, 34 * u, left + 12 * u, 34 * u);
  ctx.lineTo(right - 12 * u, 34 * u);
  ctx.quadraticCurveTo(right, 34 * u, right, 22 * u);
  ctx.lineTo(right, 7 * u);
  ctx.quadraticCurveTo(right, 0, right + 7 * u, 0);
  ctx.closePath();
  ctx.fill();
}

export function paintDesign(ctx: Ctx, W: number, H: number, fonts: Fonts, wallpaper: Wallpaper, time: string) {
  const u = W / 1512;
  ctx.save();
  ctx.translate(0, MENU_BAR * u);
  paintEditor(ctx, W, H - MENU_BAR * u, u, fonts, wallpaper);
  ctx.restore();
  paintMenuBar(ctx, W, fonts, time);
}

function paintEditor(ctx: Ctx, W: number, H: number, u: number, fonts: Fonts, wallpaper: Wallpaper) {
  const small = `500 ${15 * u}px ${fonts.body}`;
  ctx.fillStyle = "#1a2140";
  ctx.fillRect(0, 0, W, H);
  // Dotted canvas
  ctx.fillStyle = "#2b3560";
  for (let y = 70; y < 943; y += 26) for (let x = 262; x < 1250; x += 26) ctx.fillRect(x * u, y * u, 2 * u, 2 * u);
  // Bars and panels
  ctx.fillStyle = "#232c54";
  ctx.fillRect(0, 0, W, 52 * u);
  ctx.fillRect(0, 52 * u, 244 * u, H);
  ctx.fillRect(1262 * u, 52 * u, 250 * u, H);
  ctx.fillStyle = "#313d72";
  ctx.fillRect(0, 51 * u, W, 1.5 * u);
  box(ctx, 16 * u, 12 * u, 30 * u, 28 * u, 7 * u, ORANGE);
  ctx.fillStyle = "#1a2140";
  slab(ctx, 23 * u, 19 * u, 12 * u, 14 * u, 4 * u);
  ctx.fill();
  label(ctx, "rabih.app redesign", W / 2, 33 * u, `600 ${17 * u}px ${fonts.body}`, "#ffffff", "center");
  box(ctx, 1396 * u, 11 * u, 96 * u, 30 * u, 7 * u, "#3f7de0");
  label(ctx, "Share", 1444 * u, 32 * u, `600 ${16 * u}px ${fonts.body}`, "#ffffff", "center");
  label(ctx, "Layers", 20 * u, 84 * u, `600 ${16 * u}px ${fonts.body}`, "#ffffff");
  const layers: [string, number][] = [["Main menu", 0], ["Logo", 1], ["Menu items", 1], ["Projects", 2], ["Career", 2], ["About", 2], ["Player card", 1], ["Desk scene", 1], ["Projects page", 0], ["Tile", 1], ["Tile / hover", 1], ["Mobile", 0], ["Menu items", 1], ["Desk scene", 1], ["Type", 0], ["Colour", 0]];
  layers.forEach(([name, depth], i) => {
    const y = (112 + i * 32) * u;
    if (i === 3) box(ctx, 8 * u, y - 6 * u, 228 * u, 30 * u, 6 * u, "#3a56a8");
    ctx.strokeStyle = i === 3 ? "#ffffff" : "#7f92cc";
    ctx.lineWidth = 1.8 * u;
    ctx.strokeRect((22 + depth * 18) * u, y + 2 * u, 12 * u, 12 * u);
    label(ctx, name, (44 + depth * 18) * u, y + 14 * u, small, i === 3 ? "#ffffff" : "#c3d0f2");
  });

  // Desktop frame: the menu itself
  const frame = (x: number, y: number, w: number, h: number, name: string) => {
    label(ctx, name, x * u, (y - 10) * u, small, "#8fa3d8");
    ctx.save();
    ctx.beginPath();
    ctx.rect(x * u, y * u, w * u, h * u);
    ctx.clip();
    cover(ctx, wallpaper.image, wallpaper.width, wallpaper.height, x * u, y * u, w * u, h * u);
    const g = ctx.createLinearGradient(x * u, 0, (x + w) * u, 0);
    g.addColorStop(0, "rgba(24,36,82,0.94)");
    g.addColorStop(0.75, "rgba(24,36,82,0.25)");
    ctx.fillStyle = g;
    ctx.fillRect(x * u, y * u, w * u, h * u);
    ctx.restore();
  };
  frame(300, 112, 596, 336, "Main menu");
  label(ctx, "RABIH", 330 * u, 178 * u, `italic 700 ${52 * u}px ${fonts.display}`, "#ffffff");
  ctx.fillStyle = ORANGE;
  slab(ctx, 324 * u, 224 * u, 240 * u, 54 * u, 10 * u);
  ctx.fill();
  label(ctx, "PROJECTS", 346 * u, 268 * u, `italic 700 ${50 * u}px ${fonts.display}`, "#14204a");
  label(ctx, "CAREER", 344 * u, 324 * u, `italic 700 ${38 * u}px ${fonts.display}`, "#ffffff");
  label(ctx, "ABOUT", 342 * u, 364 * u, `italic 700 ${38 * u}px ${fonts.display}`, "#ffffff");
  label(ctx, "RESUME", 340 * u, 402 * u, `600 ${22 * u}px ${fonts.display}`, "#cfe0ff");
  // Selection box on the highlighted item
  ctx.strokeStyle = "#4aa3ff";
  ctx.lineWidth = 2.6 * u;
  ctx.strokeRect(318 * u, 218 * u, 256 * u, 66 * u);
  for (const [hx, hy] of [[318, 218], [574, 218], [318, 284], [574, 284]]) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect((hx - 5) * u, (hy - 5) * u, 10 * u, 10 * u);
    ctx.strokeRect((hx - 5) * u, (hy - 5) * u, 10 * u, 10 * u);
  }
  // Pointer with a name tag
  ctx.fillStyle = "#ff6f61";
  ctx.beginPath();
  ctx.moveTo(592 * u, 262 * u);
  ctx.lineTo(616 * u, 286 * u);
  ctx.lineTo(603 * u, 287 * u);
  ctx.lineTo(596 * u, 299 * u);
  ctx.closePath();
  ctx.fill();
  box(ctx, 614 * u, 292 * u, 62 * u, 26 * u, 6 * u, "#ff6f61");
  label(ctx, "Rabih", 645 * u, 310 * u, `600 ${15 * u}px ${fonts.body}`, "#ffffff", "center");

  // Projects frame
  label(ctx, "Projects page", 300 * u, 498 * u, small, "#8fa3d8");
  box(ctx, 300 * u, 508 * u, 596 * u, 402 * u, 0, "#2b3f7c");
  label(ctx, "PROJECTS", 326 * u, 566 * u, `italic 700 ${44 * u}px ${fonts.display}`, "#ffffff");
  const tones = ["#4aa3ff", "#b48cff", "#36c6a8", "#ff6f61", "#ffd166", "#7fd8ff"];
  tones.forEach((tone, i) => {
    const x = (328 + (i % 3) * 184) * u;
    const y = (592 + Math.floor(i / 3) * 152) * u;
    const g = ctx.createLinearGradient(x, y, x + 170 * u, y + 138 * u);
    g.addColorStop(0, "#5273c4");
    g.addColorStop(1, "#33498f");
    ctx.fillStyle = g;
    slab(ctx, x, y, 164 * u, 138 * u, 12 * u);
    ctx.fill();
    ctx.fillStyle = tone;
    ctx.fillRect(x, y + 131 * u, 164 * u, 7 * u);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    slab(ctx, x + 18 * u, y + 88 * u, (62 + (i % 3) * 18) * u, 14 * u, 3 * u);
    ctx.fill();
    ctx.fillStyle = "rgba(200,218,255,0.6)";
    ctx.fillRect(x + 18 * u, y + 110 * u, 96 * u, 6 * u);
  });

  // Mobile frame
  frame(952, 112, 236, 500, "Mobile");
  label(ctx, "RABIH", 972 * u, 168 * u, `italic 700 ${40 * u}px ${fonts.display}`, "#ffffff");
  ctx.fillStyle = ORANGE;
  slab(ctx, 966 * u, 412 * u, 190 * u, 42 * u, 8 * u);
  ctx.fill();
  label(ctx, "PROJECTS", 982 * u, 446 * u, `italic 700 ${38 * u}px ${fonts.display}`, "#14204a");
  label(ctx, "CAREER", 980 * u, 492 * u, `italic 700 ${30 * u}px ${fonts.display}`, "#ffffff");
  label(ctx, "ABOUT", 978 * u, 524 * u, `italic 700 ${30 * u}px ${fonts.display}`, "#ffffff");
  label(ctx, "RESUME", 976 * u, 556 * u, `600 ${20 * u}px ${fonts.display}`, "#cfe0ff");

  // Colour chips and type sample
  label(ctx, "Colour", 952 * u, 664 * u, small, "#8fa3d8");
  ["#14204a", "#1b2a55", "#4a68b8", "#cfe0ff", ORANGE].forEach((c, i) => box(ctx, (952 + i * 50) * u, 676 * u, 40 * u, 40 * u, 8 * u, c));
  label(ctx, "Type", 952 * u, 762 * u, small, "#8fa3d8");
  label(ctx, "Aa Rajdhani", 950 * u, 822 * u, `italic 700 ${56 * u}px ${fonts.display}`, "#ffffff");
  label(ctx, "Bold Italic", 952 * u, 852 * u, small, "#c3d0f2");

  // Properties
  label(ctx, "Design", 1282 * u, 84 * u, `600 ${16 * u}px ${fonts.body}`, "#ffffff");
  const props: [string, string][] = [["X  24", "Y  112"], ["W  240", "H  54"], ["Skew  -9", "R  0"]];
  props.forEach(([a, b], i) => {
    box(ctx, 1282 * u, (104 + i * 42) * u, 98 * u, 32 * u, 6 * u, "#1a2140");
    box(ctx, 1392 * u, (104 + i * 42) * u, 98 * u, 32 * u, 6 * u, "#1a2140");
    label(ctx, a, 1294 * u, (126 + i * 42) * u, small, "#c3d0f2");
    label(ctx, b, 1404 * u, (126 + i * 42) * u, small, "#c3d0f2");
  });
  label(ctx, "Fill", 1282 * u, 268 * u, `600 ${16 * u}px ${fonts.body}`, "#ffffff");
  box(ctx, 1282 * u, 284 * u, 30 * u, 30 * u, 6 * u, ORANGE);
  label(ctx, "F99E1A", 1326 * u, 305 * u, small, "#c3d0f2");
  label(ctx, "100%", 1490 * u, 305 * u, small, "#c3d0f2", "right");
  label(ctx, "Text", 1282 * u, 366 * u, `600 ${16 * u}px ${fonts.body}`, "#ffffff");
  box(ctx, 1282 * u, 382 * u, 208 * u, 34 * u, 6 * u, "#1a2140");
  label(ctx, "Rajdhani", 1294 * u, 404 * u, small, "#c3d0f2");
}

// ── Phone: hardware monitor ───────────────────────────────────────────────────

export interface Temps {
  cpuLoad: number;
  gpuLoad: number;
  clock: number;
  cpuTemp: number;
  gpuTemp: number;
  fps: number;
  time: string;
}

export function paintTemps(ctx: Ctx, W: number, H: number, fonts: Fonts, t: Temps) {
  const u = W / 540;
  ctx.fillStyle = "#04060d";
  ctx.fillRect(0, 0, W, H);
  // Status bar
  label(ctx, t.time, 44 * u, 58 * u, `600 ${27 * u}px ${fonts.body}`, "#ffffff");
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 4; i++) ctx.fillRect((392 + i * 9) * u, (54 - i * 5) * u, 6 * u, (6 + i * 5) * u);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.4 * u;
  ctx.beginPath();
  ctx.roundRect(446 * u, 38 * u, 42 * u, 21 * u, 6 * u);
  ctx.stroke();
  ctx.fillRect(450 * u, 42 * u, 28 * u, 13 * u);
  label(ctx, "SYSTEM", 44 * u, 196 * u, `italic 700 ${62 * u}px ${fonts.display}`, "#ffffff");
  ctx.fillStyle = ORANGE;
  slab(ctx, 46 * u, 212 * u, 74 * u, 7 * u, 2 * u);
  ctx.fill();

  const tile = (x: number, y: number) => box(ctx, x * u, y * u, 218 * u, 218 * u, 30 * u, "#121a33");
  const load = (y: number, name: string, value: number) => {
    tile(40, y);
    label(ctx, name, 64 * u, (y + 52) * u, `500 ${27 * u}px ${fonts.body}`, "#9fb1de");
    label(ctx, `${value}%`, 62 * u, (y + 138) * u, `600 ${84 * u}px ${fonts.display}`, "#ffffff");
    box(ctx, 64 * u, (y + 170) * u, 170 * u, 10 * u, 5 * u, "#26325c");
    box(ctx, 64 * u, (y + 170) * u, Math.max(10, 1.7 * value) * u, 10 * u, 5 * u, "#4aa3ff");
  };
  const gauge = (y: number, name: string, value: number, color: string) => {
    tile(282, y);
    const cx = 391 * u;
    const cy = (y + 106) * u;
    const from = Math.PI * 0.75;
    ctx.lineCap = "round";
    ctx.lineWidth = 15 * u;
    ctx.strokeStyle = "#26325c";
    ctx.beginPath();
    ctx.arc(cx, cy, 78 * u, from, from + Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 78 * u, from, from + (Math.PI * 1.5 * value) / 100);
    ctx.stroke();
    label(ctx, `${value}°C`, cx, cy + 18 * u, `600 ${56 * u}px ${fonts.display}`, "#ffffff", "center");
    label(ctx, name, cx, cy + 84 * u, `600 ${25 * u}px ${fonts.body}`, "#9fb1de", "center");
  };
  load(268, "CPU load", t.cpuLoad);
  gauge(268, "CPU", t.cpuTemp, ORANGE);
  load(510, "GPU load", t.gpuLoad);
  gauge(510, "GPU", t.gpuTemp, "#36c6a8");
  tile(40, 752);
  label(ctx, "Clock", 64 * u, 804 * u, `500 ${27 * u}px ${fonts.body}`, "#9fb1de");
  label(ctx, String(t.clock), 62 * u, 888 * u, `600 ${78 * u}px ${fonts.display}`, "#ffffff");
  label(ctx, "MHz", 64 * u, 930 * u, `500 ${27 * u}px ${fonts.body}`, "#9fb1de");
  tile(282, 752);
  label(ctx, "Frames", 306 * u, 804 * u, `500 ${27 * u}px ${fonts.body}`, "#9fb1de");
  label(ctx, String(t.fps), 304 * u, 888 * u, `600 ${78 * u}px ${fonts.display}`, "#ffffff");
  label(ctx, "FPS", 306 * u, 930 * u, `500 ${27 * u}px ${fonts.body}`, "#9fb1de");
  box(ctx, 190 * u, 1164 * u, 160 * u, 8 * u, 4 * u, "#ffffff");
}
