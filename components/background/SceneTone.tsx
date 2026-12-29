"use client";

// components/background/SceneTone.tsx
// Gives the main monitor in the scene behind a page a colour, for as long as the page is open.

import { useLayoutEffect } from "react";
import { setSceneTone } from "@/lib/sceneFocus";

/** Set while the page goes in, before the pointer can touch anything on it. A card that
    slides in right under the pointer changes the colour at once, and that has to come after. */
export function useSceneTone(color: string | null) {
  useLayoutEffect(() => {
    setSceneTone(color);
    return () => setSceneTone(null);
  }, [color]);
}

export default function SceneTone({ color }: { color: string }) {
  useSceneTone(color);
  return null;
}
