"use client";

// components/background/desk/DeskScene.tsx
// Runs the 3D desk behind the interface.
//
// - The camera glides to a new shot when the page or the highlighted menu item changes.
//   Opening Projects tilts it up from the desk, going back brings the desk into view again.
// - Reading pages get a soft blur, done on the graphics card with the glow.
// - prefers-reduced-motion: single still frames, no camera travel, no parallax.
// - Slow devices: resolution drops first, then the scene settles into stills.
// - Hidden tabs draw nothing.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { getSceneFocus, getSceneTone, onSceneFocus } from "@/lib/sceneFocus";
import { createDesk, type Desk } from "./desk";
import { createFinish } from "./finish";
import { pickShot, type Shot } from "./shots";

const SUBPAGE_FRAME_MS = 1000 / 30;
/** Displays faster than 100 Hz skip every other frame while the camera rests. The drift is far too slow to tell. */
const REST_FRAME_MS = 9.5;
/** A frame this late was held up by something else, such as a page that loads or a window in the background. */
const STALL_MS = 250;
/** Sharpest picture, in pixels per CSS pixel, and the most pixels worth drawing. Beyond that only very
    large dense displays go, where the loss does not show but the work would. Never below one per CSS pixel. */
const MAX_DENSITY = 1.75;
const MAX_PIXELS = 6_000_000;
/** How briskly the camera moves. At 6 it arrives after about a second. */
const PACE = 6;

/** The parts of a shot that glide, in one list */
const parts = (s: Shot) => [...s.position, ...s.target, ...s.shift, s.fov, s.blur, s.clear];

interface DeskSceneProps {
  pathname: string;
  /** True once the scene shows, false when the graphics card gives up on it. */
  onLive: (live: boolean) => void;
}

export default function DeskScene({ pathname, onLive }: DeskSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef(pathname);
  const wakeRef = useRef<() => void>(() => {});
  const liveRef = useRef(onLive);

  useEffect(() => {
    liveRef.current = onLive;
  }, [onLive]);

  useEffect(() => {
    pathRef.current = pathname;
    wakeRef.current();
  }, [pathname]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // Made by hand, because three.js always asks for a see-through canvas. A solid one
    // spares the browser from blending it with what lies underneath, on every frame.
    const canvas = document.createElement("canvas");
    canvas.style.display = "block";
    const context = canvas.getContext("webgl2", { alpha: false, depth: false, stencil: false, antialias: false, powerPreference: "high-performance" });
    if (!context) return; // No WebGL: the still image underneath stays visible.
    const renderer = new THREE.WebGLRenderer({ canvas, context });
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
    let moving = false;
    // What the display deserves, and what a slow device has been brought down to
    const density = () =>
      Math.min(window.devicePixelRatio || 1, MAX_DENSITY, Math.max(1, Math.sqrt(MAX_PIXELS / (window.innerWidth * window.innerHeight))));
    let limit = MAX_DENSITY;
    let quality = density();
    let stills = motion.matches;
    let slowFrames = 0;
    let softFrames = 0;
    let measured = 0;

    const pointer = { x: 0, y: 0 };
    const sway = { x: 0, y: 0 };
    const onSubpage = () => pathRef.current !== "/";
    const shot = () => pickShot(pathRef.current, getSceneFocus(), window.innerWidth, window.innerHeight);
    let view = parts(shot());
    let speed = view.map(() => 0);

    function snap() {
      view = parts(shot());
      speed = view.map(() => 0);
      moving = false;
    }

    /** A critically damped spring: leaves softly, lands softly, and may change its mind on the way. */
    function glide(goal: number[], dt: number) {
      const fade = Math.exp(-PACE * dt);
      moving = false;
      goal.forEach((end, i) => {
        const away = view[i] - end;
        const pull = (speed[i] + PACE * away) * dt;
        speed[i] = (speed[i] - PACE * pull) * fade;
        view[i] = end + (away + pull) * fade;
        moving ||= Math.abs(view[i] - end) > 0.002;
      });
    }

    function setSize() {
      quality = Math.min(density(), limit);
      renderer.setPixelRatio(quality);
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.getDrawingBufferSize(buffer);
      finish.resize(buffer.x, buffer.y);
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
      const [x, y, z, tx, ty, tz, right, up, fov, blur, clear] = view;
      camera.position.set(x + sway.x, y + sway.y, z);
      camera.lookAt(tx, ty, tz);
      camera.fov = fov;
      camera.setViewOffset(w, h, -right * w, up * h, w, h);
      finish.render(desk.scene, camera, blur, clear, stills ? 0 : (clock * 60) % 61);
    }

    function still() {
      if (!desk) return;
      snap();
      desk.animate(clock, shot().monitor, getSceneTone(), 1, true);
      draw();
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const reading = onSubpage();
      // On a busy page a frame can carry a time from before the scene woke up. Going back in time
      // would make everything that eases overshoot, and the light of the strip flare up.
      const elapsed = Math.max(0, now - last);
      if (!moving && elapsed < (reading ? SUBPAGE_FRAME_MS - 2 : REST_FRAME_MS)) return;
      last = now;
      const dt = Math.min(elapsed / 1000, 0.1);
      clock += dt;

      const next = shot();
      glide(parts(next), dt);

      // Slow idle drift plus a little pointer parallax, calmer behind text
      const drift = 1 - Math.exp(-dt * 3);
      const reach = reading ? 0.5 : 1;
      sway.x += ((pointer.x * 0.55 + Math.sin(clock * 0.22) * 0.18) * reach - sway.x) * drift;
      sway.y += ((-pointer.y * 0.28 + Math.sin(clock * 0.17) * 0.08) * reach - sway.y) * drift;

      desk!.animate(clock, next.monitor, getSceneTone(), dt, false);
      draw();
      watchSpeed(elapsed, reading);
    }

    // Judge speed over 24 frames at a time.
    // Below 24 fps: lower the resolution, then settle into stills.
    // Below 42 fps on the menu: only trim the extra sharpness of dense screens.
    function watchSpeed(elapsed: number, reading: boolean) {
      if (elapsed > STALL_MS) return;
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
      limit = next;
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
      liveRef.current(false);
    };

    let waiting = 0;
    function whenIdle(job: () => void) {
      // Safari has no requestIdleCallback
      waiting = window.requestIdleCallback ? window.requestIdleCallback(job, { timeout: 1000 }) : window.setTimeout(job, 200);
    }
    function prepare() {
      if (!disposed && desk?.prepare()) whenIdle(prepare);
    }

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
        // Get everything onto the graphics card in small steps, before the first frame asks for all of it
        await Promise.all([renderer.compileAsync(made.scene, camera), finish.compile()]);
        if (!disposed) await made.upload();
        if (disposed) return made.dispose();
        desk = made;
        resize();
        liveRef.current(true);
        wake();
        // Highlighting a menu item should not have to wait for its picture
        if (window.matchMedia("(hover: hover)").matches) whenIdle(prepare);
      })
      .catch(() => {}); // A file did not load: the still image stays.

    return () => {
      disposed = true;
      stop();
      (window.cancelIdleCallback ?? window.clearTimeout)(waiting);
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
