"use client";

// components/background/AnimatedBackground.tsx
// Full-viewport background: the 3D desk, over a still image of the same scene.
//
// Layers (bottom to top):
//   still image   shows at once, and stays if WebGL is unavailable
//   3D scene      loaded after the page, fades in when its first frame is ready
//   shade         keeps the menu readable; heavier and blurred on subpages

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";

const SetupScene = dynamic(() => import("./setup/SetupScene"), { ssr: false });

interface AnimatedBackgroundProps {
  pathname: string;
  blurred?: boolean;
}

export default function AnimatedBackground({ pathname, blurred = false }: AnimatedBackgroundProps) {
  const [ready, setReady] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);

  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <div className={`scene-layer ${blurred ? "is-blurred" : ""}`}>
        <div className="scene-still" />
        <div className="scene-live" style={{ opacity: ready ? 1 : 0 }}>
          <SetupScene pathname={pathname} onReady={handleReady} />
        </div>
      </div>
      <div className="scene-shade-menu" style={{ opacity: blurred ? 0 : 1 }} />
      <div className="scene-shade-page" style={{ opacity: blurred ? 1 : 0 }} />
    </div>
  );
}
