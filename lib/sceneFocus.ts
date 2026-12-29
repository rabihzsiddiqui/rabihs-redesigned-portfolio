// lib/sceneFocus.ts
// Tiny store that lets the main menu talk to the 3D background.
// Highlighting a menu item sets the focus, and the scene reads it every frame.

export type SceneFocus = "projects" | "career" | "about" | null;

let focus: SceneFocus = null;
const listeners = new Set<() => void>();

export function setSceneFocus(next: SceneFocus) {
  if (next === focus) return;
  focus = next;
  listeners.forEach((listener) => listener());
}

export function getSceneFocus() {
  return focus;
}

export function onSceneFocus(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
