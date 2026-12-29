// components/background/desk/shots.ts
// Where the camera stands and how far it zooms for each page and highlighted menu item.
//
// The desk was path traced from one spot, EYE. From there the picture is exact at any
// zoom, so pages pan and zoom from that spot. The menu shots take one small step off
// it, enough to feel the depth without seeing around the objects.

import type { SceneFocus } from "@/lib/sceneFocus";
import { DESK } from "./deskData";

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
}

const EYE = [...DESK.eye.position] as Point;

/** Right edge of the text column on the About page, in pixels */
const ABOUT_TEXT = 868;

/** Landscape: the menu sits on the left, so the desk moves right. */
const WIDE = {
  home: { position: EYE, target: [0.5, 3.85, -3], fov: 34, shift: [0.155, 0.012] },
  homeProjects: { position: [-2.3, 4.72, 18.3], target: [0.55, 3.95, -3], fov: 34, shift: [0.155, 0.01] },
  homeAbout: { position: [-2.1, 4.9, 18], target: [1.3, 4.1, -3], fov: 34, shift: [0.175, 0.005] },
  projects: { position: EYE, target: [-0.6, 4.3, -3], fov: 24, shift: [0, 0] },
  about: { position: EYE, target: [6.4, 4.6, -3], fov: 22.5, shift: [0.3, 0] },
} satisfies Record<string, Framing>;

/** Portrait: the menu sits at the bottom, so the desk moves up. */
const TALL = {
  home: { position: EYE, target: [3, 4.4, -3], fov: 56, shift: [0, 0.14] },
  homeProjects: { position: EYE, target: [2, 4.4, -3], fov: 52, shift: [0, 0.14] },
  homeAbout: { position: EYE, target: [4, 4.6, -3], fov: 52, shift: [0, 0.14] },
  projects: { position: EYE, target: [-0.4, 4.3, -3], fov: 33, shift: [0, 0.12] },
  about: { position: EYE, target: [6.2, 4.9, -3], fov: 33, shift: [0, 0.16] },
} satisfies Record<string, Framing>;

function pick(set: typeof WIDE | typeof TALL, pathname: string, focus: SceneFocus): Framing {
  if (pathname.startsWith("/projects")) return set.projects;
  if (pathname.startsWith("/about")) return set.about;
  if (focus === "projects") return set.homeProjects;
  if (focus === "about") return set.homeAbout;
  return set.home;
}

export function pickShot(pathname: string, focus: SceneFocus, width: number, height: number): Shot {
  const aspect = width / height;
  const tall = aspect < 0.95;
  const framing = pick(tall ? TALL : WIDE, pathname, focus);
  // Zoom out when the window is narrower than the shot was framed for, and
  // zoom in on portrait tablets, which have room for a larger desk.
  const wider = tall ? Math.min(1.1, Math.max(0.78, 0.46 / aspect)) : Math.max(1, 1.6 / aspect);
  const half = (framing.fov * Math.PI) / 360;
  const fov = (Math.atan(Math.tan(half) * wider) * 360) / Math.PI;
  const shot: Shot = { ...framing, fov, blur: pathname === "/" ? 0 : 1, clear: 2 };

  // About works like a career profile: text on the left, the figures in full view beside it
  if (pathname.startsWith("/about") && !tall && width > 1160) {
    const text = ABOUT_TEXT / width;
    shot.shift = [text / 2, 0]; // the middle of what is left
    shot.clear = text + 0.04;
    shot.fov *= Math.min(1.25, Math.max(1, 500 / (width - ABOUT_TEXT)));
  }
  return shot;
}
