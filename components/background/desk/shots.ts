// components/background/desk/shots.ts
// Where the camera stands and how far it zooms for each page and highlighted menu item.
//
// - Main menu: the whole desk, with a small step closer to whatever is highlighted.
// - Projects: the camera tilts up to the light on the wall and goes out of focus.
// - Career: a pan to the figures. About: a push in on the screens.
//
// The desk was path traced from one spot, EYE. From there the picture is exact at any
// angle and zoom, so pages turn and zoom from that spot. The menu shots take one small
// step off it, enough to feel the depth without seeing around the objects.

import type { SceneFocus } from "@/lib/sceneFocus";
import { DESK } from "./deskData";
import type { MainView } from "./paintScreens";

type Point = [number, number, number];

interface Framing {
  position: Point;
  target: Point;
  /** Vertical angle of view in degrees */
  fov: number;
  /** Slides the picture across the screen, as a fraction of its size.
      Positive x moves the desk right, positive y moves it up. */
  shift: [number, number];
}

export interface Shot extends Framing {
  /** Blur behind reading pages, 0 to 1 */
  blur: number;
  /** Where the picture turns sharp again, as a fraction of the width. 2 is never. */
  clear: number;
  /** What the main monitor shows. Behind text that is the bare wallpaper, so nothing there can be read. */
  monitor: MainView | "clock" | "wallpaper";
}

const EYE = [...DESK.eye.position] as Point;

/** Pages with text on the left and the desk in full view beside it, in wide windows.
    from = where the free part starts, clear = where the blur has to end, both in pixels.
    span = how much of the desk has to fit in the free part. */
function beside(pathname: string, height: number) {
  if (pathname.startsWith("/career")) return { from: 868, clear: 900, span: 0.28 };
  if (pathname.startsWith("/about")) {
    // The slanted panel, halfway up and at its foot: the same sums as .scene-panel in globals.css
    const foot = 76 + 34 * Math.min(22, Math.max(16, height * 0.0175));
    return { from: foot + height * 0.15, clear: foot, span: 0.4 };
  }
  return null;
}

/** Landscape: the menu sits on the left, so the desk moves right. The chair, pulled up to the desk, is behind the menu. */
const WIDE = {
  home: { position: EYE, target: [0.5, 3.85, -3], fov: 42.4, shift: [0.188, 0.086] },
  homeProjects: { position: [-2.3, 4.72, 18.3], target: [0.55, 3.95, -3], fov: 41.8, shift: [0.178, 0.076] },
  homeCareer: { position: [-2.1, 4.9, 18], target: [1.3, 4.1, -3], fov: 41.6, shift: [0.2, 0.07] },
  homeAbout: { position: [-2.3, 4.75, 18.2], target: [0.2, 3.9, -3], fov: 39, shift: [0.18, 0.075] },
  projects: { position: EYE, target: [0.5, 10.7, -3], fov: 40, shift: [0, 0] },
  career: { position: EYE, target: [6.7, 4.6, -3], fov: 22.5, shift: [0.3, 0] },
  about: { position: EYE, target: [-0.35, 3.7, -3], fov: 24, shift: [0.3, 0] },
} satisfies Record<string, Framing>;

/** Portrait: the menu sits at the bottom, so the desk moves up. */
const TALL = {
  home: { position: EYE, target: [3.5, 4.4, -3], fov: 56, shift: [0, 0.14] },
  homeProjects: { position: EYE, target: [2.4, 4.4, -3], fov: 52, shift: [0, 0.14] },
  homeCareer: { position: EYE, target: [4.4, 4.6, -3], fov: 52, shift: [0, 0.14] },
  homeAbout: { position: EYE, target: [1.6, 4.4, -3], fov: 48, shift: [0, 0.14] },
  projects: { position: EYE, target: [2, 10, -3], fov: 44, shift: [0, 0] },
  career: { position: EYE, target: [6.5, 4.9, -3], fov: 33, shift: [0, 0.16] },
  about: { position: EYE, target: [0.4, 4.2, -3], fov: 33, shift: [0, 0.12] },
} satisfies Record<string, Framing>;

function pick(set: typeof WIDE | typeof TALL, pathname: string, focus: SceneFocus): Framing {
  if (pathname.startsWith("/projects")) return set.projects;
  if (pathname.startsWith("/career")) return set.career;
  if (pathname.startsWith("/about")) return set.about;
  if (focus === "projects") return set.homeProjects;
  if (focus === "career") return set.homeCareer;
  if (focus === "about") return set.homeAbout;
  return set.home;
}

const DEGREES = 180 / Math.PI;

export function pickShot(pathname: string, focus: SceneFocus, width: number, height: number): Shot {
  const aspect = width / height;
  const tall = aspect < 0.95;
  const framing = pick(tall ? TALL : WIDE, pathname, focus);
  // Zoom out when the window is narrower than the shot was framed for, and
  // zoom in on portrait tablets, which have room for a larger desk.
  const wider = tall ? Math.min(1.1, Math.max(0.78, 0.46 / aspect)) : Math.max(1, (pathname === "/" ? 1.72 : 1.6) / aspect);
  const fov = 2 * DEGREES * Math.atan(Math.tan(framing.fov / 2 / DEGREES) * wider);
  const shot: Shot = pathname === "/"
    ? { ...framing, fov, blur: 0, clear: 2, monitor: focus ?? "clock" }
    : { ...framing, fov, blur: 1, clear: 2, monitor: "wallpaper" };

  const free = tall || width <= 1160 ? null : beside(pathname, height);
  if (free) {
    const fit = 2 * DEGREES * Math.atan((height * free.span) / (2 * (width - free.from)));
    shot.fov = Math.min(framing.fov * 1.3, Math.max(framing.fov, fit));
    shot.shift = [free.from / width / 2, 0]; // the middle of the free part
    shot.clear = free.clear / width;
    // About ends with "so I rebuilt it as a portfolio", and there it is
    if (pathname.startsWith("/about")) shot.monitor = "site";
  }
  return shot;
}
