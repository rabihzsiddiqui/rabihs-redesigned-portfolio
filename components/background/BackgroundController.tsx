"use client";

// components/background/BackgroundController.tsx
// Reads the current pathname and passes the `blurred` prop to AnimatedBackground.
// Lives in the root layout so blur transitions happen on every route change
// without duplicating the background element.
// Every page with text on it is blurred. Only the main menu is not.

import { usePathname } from "next/navigation";
import AnimatedBackground from "./AnimatedBackground";

export default function BackgroundController() {
  const pathname = usePathname();
  const blurred = pathname !== "/";
  return <AnimatedBackground pathname={pathname} blurred={blurred} />;
}
