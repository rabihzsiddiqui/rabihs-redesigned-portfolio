// components/background/setup/camera.ts
// Where the camera stands for each page and each highlighted menu item.

import type { SceneFocus } from "@/lib/sceneFocus";

export interface Shot {
  position: [number, number, number];
  target: [number, number, number];
  /** Slides the picture across the screen, as a fraction of its size.
      Positive x moves the desk right, positive y moves it up. */
  shift: [number, number];
}

const WIDE = {
  home: { position: [-2.6, 4.7, 18.2], target: [0.5, 3.8, -3], shift: [0.165, 0.01] },
  homeProjects: { position: [-2.2, 4.6, 16.2], target: [0.2, 4, -3], shift: [0.165, 0] },
  homeAbout: { position: [-0.9, 5.1, 16.6], target: [1.3, 4.5, -3], shift: [0.2, 0] },
  projects: { position: [-0.9, 4.6, 7.2], target: [-0.7, 4.4, -3.3], shift: [0, 0] },
  about: { position: [2.6, 6.4, 7.4], target: [5.6, 5.4, -3], shift: [0.24, 0] },
} satisfies Record<string, Shot>;

const TALL = {
  home: { position: [-1.6, 5.2, 27], target: [-0.6, 4, -3], shift: [0, 0.2] },
  homeProjects: { position: [-1.2, 5, 25], target: [-0.6, 4.3, -3], shift: [0, 0.2] },
  homeAbout: { position: [1.6, 5.4, 25], target: [2.6, 4.4, -3], shift: [0, 0.2] },
  projects: { position: [-0.9, 4.6, 11], target: [-0.7, 4.4, -3.3], shift: [0, 0.1] },
  about: { position: [3.4, 6.2, 9], target: [6, 5, -3], shift: [0, 0.1] },
} satisfies Record<string, Shot>;

export function pickShot(pathname: string, focus: SceneFocus, aspect: number): Shot {
  const set = aspect < 0.95 ? TALL : WIDE;
  if (pathname.startsWith("/projects")) return set.projects;
  if (pathname.startsWith("/about")) return set.about;
  if (focus === "projects") return set.homeProjects;
  if (focus === "about") return set.homeAbout;
  return set.home;
}
