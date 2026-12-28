"use client";

// components/background/setup/SetupScene.tsx
// Runs the 3D desk behind the interface.
//
// - The camera glides to a new shot when the page or the highlighted menu item changes.
// - prefers-reduced-motion: single still frames, no camera travel, no parallax.
// - Slow devices: resolution drops first, then the scene settles into stills.
// - Hidden tabs draw nothing.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { getSceneFocus, onSceneFocus } from "@/lib/sceneFocus";
import { buildSetup } from "./buildSetup";
import { pickShot, type Shot } from "./camera";

const FOV = 34;
const SUBPAGE_FRAME_MS = 1000 / 30;

interface SetupSceneProps {
  pathname: string;
  onReady: () => void;
}

export default function SetupScene({ pathname, onReady }: SetupSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef(pathname);
  const wakeRef = useRef<() => void>(() => {});
  const readyRef = useRef(onReady);

  useEffect(() => {
    readyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    pathRef.current = pathname;
    wakeRef.current();
  }, [pathname]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      return; // No WebGL: the still image underneath stays visible.
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    host.appendChild(renderer.domElement);

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 80);
    let setup: ReturnType<typeof buildSetup> | null = null;
    let disposed = false;
    let frame = 0;
    let last = 0;
    let clock = 0;
    let quality = Math.min(window.devicePixelRatio || 1, 1.75);
    let stills = motion.matches;
    let slowFrames = 0;
    let softFrames = 0;
    let measured = 0;

    const pointer = { x: 0, y: 0 };
    const sway = { x: 0, y: 0 };
    const position = new THREE.Vector3();
    const target = new THREE.Vector3();
    const shift = new THREE.Vector2();
    const goal = new THREE.Vector3();

    const shot = (): Shot => pickShot(pathRef.current, getSceneFocus(), camera.aspect);

    function snap() {
      const s = shot();
      position.set(...s.position);
      target.set(...s.target);
      shift.set(...s.shift);
    }

    function resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      renderer.setPixelRatio(quality);
      renderer.setSize(w, h);
      snap();
      draw();
    }

    function draw() {
      if (!setup) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.position.set(position.x + sway.x, position.y + sway.y, position.z);
      camera.lookAt(target);
      camera.setViewOffset(w, h, -shift.x * w, shift.y * h, w, h);
      renderer.render(setup.scene, camera);
    }

    function still() {
      if (!setup) return;
      snap();
      setup.mainScreen.update(getSceneFocus(), 1, true);
      draw();
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const onSubpage = pathRef.current !== "/";
      const elapsed = now - last;
      if (onSubpage && elapsed < SUBPAGE_FRAME_MS - 2) return;
      last = now;
      const dt = Math.min(elapsed / 1000, 0.1);
      clock += dt;

      const s = shot();
      const ease = 1 - Math.exp(-dt * 2.6);
      position.lerp(goal.set(...s.position), ease);
      target.lerp(goal.set(...s.target), ease);
      shift.x += (s.shift[0] - shift.x) * ease;
      shift.y += (s.shift[1] - shift.y) * ease;

      // Slow idle drift plus a little pointer parallax
      const drift = 1 - Math.exp(-dt * 3);
      sway.x += (pointer.x * 0.55 + Math.sin(clock * 0.22) * 0.18 - sway.x) * drift;
      sway.y += (-pointer.y * 0.28 + Math.sin(clock * 0.17) * 0.08 - sway.y) * drift;

      setup!.animate(clock);
      setup!.mainScreen.update(getSceneFocus(), dt, false);
      draw();
      watchSpeed(elapsed, onSubpage);
    }

    // Judge speed over 24 frames at a time.
    // Below 24 fps: lower the resolution, then settle into stills.
    // Below 42 fps on the menu: only trim the extra sharpness of dense screens.
    function watchSpeed(elapsed: number, onSubpage: boolean) {
      measured++;
      if (elapsed > (onSubpage ? 62 : 42)) slowFrames++;
      if (!onSubpage && elapsed > 24) softFrames++;
      if (measured < 24) return;
      const struggling = slowFrames > 14;
      const uneven = softFrames > 14;
      measured = 0;
      slowFrames = 0;
      softFrames = 0;
      if (struggling && quality <= 0.8) {
        stills = true;
        stop();
        still();
      } else if (struggling) {
        setQuality(Math.max(0.75, quality * 0.7));
      } else if (uneven && quality > 1) {
        setQuality(Math.max(1, quality * 0.8));
      }
    }

    function setQuality(next: number) {
      quality = next;
      renderer.setPixelRatio(quality);
      draw(); // Resizing clears the canvas, so repaint before the browser shows it
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function wake() {
      if (!setup || document.hidden) return;
      if (stills) still();
      else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    wakeRef.current = wake;

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onVisibility = () => (document.hidden ? stop() : wake());
    const onMotion = () => {
      stills = motion.matches;
      stop();
      wake();
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
      renderer.domElement.style.display = "none";
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    const unsubscribe = onSceneFocus(wake);

    // The monitor texture draws text, so wait for the display font first.
    const face = getComputedStyle(document.documentElement).getPropertyValue("--font-barlow-condensed").trim();
    const fonts = face ? document.fonts.load(`italic 700 40px ${face}`) : Promise.resolve([]);
    fonts
      .catch(() => [])
      .then(async () => {
        if (disposed) return;
        setup = buildSetup(renderer);
        resize();
        await renderer.compileAsync(setup.scene, camera);
        if (disposed) return;
        resize();
        readyRef.current();
        wake();
      });

    return () => {
      disposed = true;
      stop();
      wakeRef.current = () => {};
      unsubscribe();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      setup?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="absolute inset-0" />;
}
