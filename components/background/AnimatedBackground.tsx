"use client";

// components/background/AnimatedBackground.tsx
// Full-viewport background: the 3D desk, over a still image of the same scene.
//
// Layers (bottom to top):
//   still image   shows at once, and stays if WebGL is unavailable
//   3D scene      loaded after the page, fades in when its first frame is ready
//   shades        keep the text readable. Which one shows depends on the page, see globals.css

import { useState } from "react";
import dynamic from "next/dynamic";

const DeskScene = dynamic(() => import("./desk/DeskScene"), { ssr: false });

interface AnimatedBackgroundProps {
  pathname: string;
  blurred?: boolean;
}

export default function AnimatedBackground({ pathname, blurred = false }: AnimatedBackgroundProps) {
  const [live, setLive] = useState(false);
  const page = pathname.split("/")[1] || "menu";

  return (
    <div aria-hidden="true" data-page={page} className="scene fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <div className={`scene-still ${blurred ? "is-blurred" : ""} ${live ? "is-covered" : ""}`} />
      <div className="scene-live" style={{ opacity: live ? 1 : 0 }}>
        <DeskScene pathname={pathname} onLive={setLive} />
      </div>
      <div className="scene-shade-menu" />
      <div className="scene-shade-page" />
      <div className="scene-shade-career" />
      <div className="scene-panel" />
    </div>
  );
}
