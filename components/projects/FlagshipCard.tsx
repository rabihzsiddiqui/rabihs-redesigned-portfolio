"use client";

// components/projects/FlagshipCard.tsx
// Wide card with key art for a flagship game, in the first row of /projects.
//
// Wide windows: the card under the pointer or in keyboard focus widens, glows gold and
// shows its description, tech and VIEW. Its neighbours give up the room.
// Narrow windows: cards are stacked and always show everything.
// Styles are in globals.css (.flagship).

import Link from "next/link";
import { useRef } from "react";
import { motion } from "framer-motion";
import type { Project } from "@/lib/data";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { categoryCardVariant } from "./CategoryCard";
import FlagshipArt from "./FlagshipArt";

/** Lights the scene behind the page while a flagship is highlighted */
const GOLD = "#f2c14e";

const MotionLink = motion.create(Link);

export default function FlagshipCard({ project, arriving }: { project: Project; arriving: boolean }) {
  const clip = useRef<HTMLVideoElement>(null);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");

  const play = () => {
    // Leaving the card before the clip has started rejects this, and that is fine
    if (!still) clip.current?.play().catch(() => {});
  };
  const stop = () => clip.current?.pause();

  return (
    <MotionLink
      href={`/projects/${project.slug}`}
      className="flagship"
      data-tone={GOLD}
      variants={categoryCardVariant}
      custom={arriving}
      onPointerEnter={(e) => e.pointerType !== "touch" && play()}
      onPointerLeave={stop}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && play()}
      onBlur={stop}
    >
      <span className="flagship-art">
        <FlagshipArt project={project} sizes="(max-width: 959px) 100vw, 50vw" />
        {project.flagship?.loop && (
          <video
            ref={clip}
            className="flagship-clip"
            src={project.flagship.loop}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={(e) => (e.currentTarget.dataset.on = "")}
            onPause={(e) => delete e.currentTarget.dataset.on}
          />
        )}
      </span>

      <span className="flagship-tag">FLAGSHIP</span>
      {project.flagship?.wip && <span className="wip-tag">WIP</span>}

      <span className="flagship-plate">
        <span className="flagship-name">{project.nameUpper}</span>
        <span className="flagship-kind">{project.category}</span>
        <span className="flagship-more">
          <span>
            <span className="flagship-note">{project.shortDescription}</span>
            <span className="flagship-foot">
              <span className="flagship-tags">
                {project.tags.slice(0, 4).map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </span>
              <span className="flagship-view">
                VIEW
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M3 7h8M8 4l3 3-3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </span>
          </span>
        </span>
      </span>
    </MotionLink>
  );
}
