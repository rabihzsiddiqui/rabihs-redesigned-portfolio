"use client";

// components/background/AnimatedBackground.tsx
// Full-viewport background: the 3D desk, over a still image of the same scene.
//
// Layers (bottom to top):
//   still image   shows at once, and stays if WebGL is unavailable
//   3D scene      loaded after the page, fades in when its first frame is ready
//   shade         keeps the menu readable; heavier on subpages

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";

const DeskScene = dynamic(() => import("./desk/DeskScene"), { ssr: false });

interface AnimatedBackgroundProps {
  pathname: string;
  blurred?: boolean;
}

export default function AnimatedBackground({ pathname, blurred = false }: AnimatedBackgroundProps) {
  const [ready, setReady] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);
  const about = pathname.startsWith("/about");

  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <div className={`scene-still ${blurred ? "is-blurred" : ""}`} />
      <div className="scene-live" style={{ opacity: ready ? 1 : 0 }}>
        <DeskScene pathname={pathname} onReady={handleReady} />
      </div>
      <div className="scene-shade-menu" style={{ opacity: blurred ? 0 : 1 }} />
      <div className="scene-shade-page" style={{ opacity: blurred && !about ? 1 : 0 }} />
      <div className="scene-shade-about" style={{ opacity: about ? 1 : 0 }} />
    </div>
  );
}
