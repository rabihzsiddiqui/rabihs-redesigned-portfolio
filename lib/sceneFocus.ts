// lib/sceneFocus.ts
// Tiny store that lets the pages talk to the 3D background.
// Highlighting a menu item sets the focus, looking at a project sets the tone.
// The scene reads both every frame.

export type SceneFocus = "projects" | "career" | "about" | null;

let focus: SceneFocus = null;
let tone: string | null = null;
const listeners = new Set<() => void>();

export function setSceneFocus(next: SceneFocus) {
  if (next === focus) return;
  focus = next;
  listeners.forEach((listener) => listener());
}

export function getSceneFocus() {
  return focus;
}

/** Colour ("#rrggbb") that the main monitor takes on. The LED strip behind it follows the screen. */
export function setSceneTone(next: string | null) {
  if (next === tone) return;
  tone = next;
  listeners.forEach((listener) => listener());
}

export function getSceneTone() {
  return tone;
}

export function onSceneFocus(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
