"use client";

// components/background/desk/DeskScene.tsx
// Runs the 3D desk behind the interface.
//
// - The camera glides to a new shot when the page or the highlighted menu item changes.
// - Reading pages get a soft blur, done on the graphics card with the glow.
// - prefers-reduced-motion: single still frames, no camera travel, no parallax.
// - Slow devices: resolution drops first, then the scene settles into stills.
// - Hidden tabs draw nothing.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { getSceneFocus, onSceneFocus } from "@/lib/sceneFocus";
import { createDesk, type Desk } from "./desk";
import { createFinish } from "./finish";
import { pickShot, type Shot } from "./shots";

const SUBPAGE_FRAME_MS = 1000 / 30;

interface DeskSceneProps {
  pathname: string;
  onReady: () => void;
}

export default function DeskScene({ pathname, onReady }: DeskSceneProps) {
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
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    } catch {
      return; // No WebGL: the still image underneath stays visible.
    }
    // The pictures already hold display colours, so nothing may convert them again
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    host.appendChild(renderer.domElement);

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const camera = new THREE.PerspectiveCamera(34, 1, 2, 80);
    const finish = createFinish(renderer);
    const buffer = new THREE.Vector2();
    let desk: Desk | null = null;
    let disposed = false;
    let frame = 0;
    let last = 0;
    let clock = 0;
    let blur = 0;
    let clear = 2;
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

    const onSubpage = () => pathRef.current !== "/";
    const shot = (): Shot => pickShot(pathRef.current, getSceneFocus(), window.innerWidth, window.innerHeight);

    function snap() {
      const s = shot();
      position.set(...s.position);
      target.set(...s.target);
      shift.set(...s.shift);
      camera.fov = s.fov;
      blur = s.blur;
      clear = s.clear;
    }

    function setSize() {
      renderer.setPixelRatio(quality);
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.getDrawingBufferSize(buffer);
      finish.resize(buffer.x, buffer.y);
      desk?.setHeight(buffer.y);
    }

    function resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      setSize();
      snap();
      draw();
    }

    function draw() {
      if (!desk) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.position.set(position.x + sway.x, position.y + sway.y, position.z);
      camera.lookAt(target);
      camera.setViewOffset(w, h, -shift.x * w, shift.y * h, w, h);
      finish.render(desk.scene, camera, blur, clear, stills ? 0 : (clock * 60) % 61);
    }

    function still() {
      if (!desk) return;
      snap();
      desk.animate(clock, getSceneFocus(), onSubpage(), 1, true);
      draw();
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const reading = onSubpage();
      const elapsed = now - last;
      if (reading && elapsed < SUBPAGE_FRAME_MS - 2) return;
      last = now;
      const dt = Math.min(elapsed / 1000, 0.1);
      clock += dt;

      const s = shot();
      const ease = 1 - Math.exp(-dt * 2.6);
      position.lerp(goal.set(...s.position), ease);
      target.lerp(goal.set(...s.target), ease);
      shift.x += (s.shift[0] - shift.x) * ease;
      shift.y += (s.shift[1] - shift.y) * ease;
      camera.fov += (s.fov - camera.fov) * ease;
      blur += (s.blur - blur) * ease;
      clear += (s.clear - clear) * ease;

      // Slow idle drift plus a little pointer parallax, calmer behind text
      const drift = 1 - Math.exp(-dt * 3);
      const reach = reading ? 0.5 : 1;
      sway.x += ((pointer.x * 0.55 + Math.sin(clock * 0.22) * 0.18) * reach - sway.x) * drift;
      sway.y += ((-pointer.y * 0.28 + Math.sin(clock * 0.17) * 0.08) * reach - sway.y) * drift;

      desk!.animate(clock, getSceneFocus(), reading, dt, false);
      draw();
      watchSpeed(elapsed, reading);
    }

    // Judge speed over 24 frames at a time.
    // Below 24 fps: lower the resolution, then settle into stills.
    // Below 42 fps on the menu: only trim the extra sharpness of dense screens.
    function watchSpeed(elapsed: number, reading: boolean) {
      measured++;
      if (elapsed > (reading ? 62 : 42)) slowFrames++;
      if (!reading && elapsed > 24) softFrames++;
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
      setSize();
      draw(); // Resizing clears the canvas, so repaint before the browser shows it
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function wake() {
      if (!desk || document.hidden) return;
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

    // Phones get the half-size pictures
    const small = Math.max(window.innerWidth, window.innerHeight) * quality < 1300;
    createDesk(renderer, small)
      .then(async (made) => {
        if (disposed) return made.dispose();
        desk = made;
        resize();
        await renderer.compileAsync(desk.scene, camera);
        if (disposed) return;
        resize();
        readyRef.current();
        wake();
      })
      .catch(() => {}); // A file did not load: the still image stays.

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
      desk?.dispose();
      finish.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="absolute inset-0" />;
}
