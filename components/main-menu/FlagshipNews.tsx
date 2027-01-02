"use client";

// components/main-menu/FlagshipNews.tsx
// The news card in the corner of the main menu. It turns from one flagship game to the next.
// On upright screens it is a slim strip below the menu, so that the desk stays in view.
//
// The bar of the current game fills up, and the next one comes when it is full. Pointing at
// the card, focusing it or the pause button holds the bar. With reduced motion nothing
// moves by itself, and the bars only work as buttons. Styles are in globals.css (.news).

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { flagships } from "@/lib/data";
import { useMediaQuery } from "@/lib/useMediaQuery";
import FlagshipArt from "@/components/projects/FlagshipArt";

export default function FlagshipNews() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");

  return (
    <motion.section
      className="news"
      aria-roledescription="carousel"
      aria-label="flagship games"
      data-paused={paused || undefined}
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0, transition: { duration: 0.5, delay: 0.35, ease: "easeOut" } }}
    >
      <div className="news-stage">
        {flagships.map((project, i) => (
          <Link
            key={project.slug}
            href={`/projects/${project.slug}`}
            className="news-card"
            data-current={i === current || undefined}
            inert={i !== current}
          >
            <span className="news-art">
              <FlagshipArt project={project} sizes="(max-aspect-ratio: 19/20) 200px, 460px" />
            </span>
            <span className="flagship-tag">FLAGSHIP</span>
            {project.flagship?.wip && <span className="wip-tag">WIP</span>}
            <span className="news-plate">
              <span className="news-name">{project.nameUpper}</span>
              <span className="news-kind">{project.category}</span>
              <span className="news-note">{project.shortDescription}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="news-bars">
        {flagships.map((project, i) => (
          <button
            key={project.slug}
            type="button"
            className="news-bar"
            aria-label={`show ${project.name}`}
            aria-current={i === current || undefined}
            onClick={() => setCurrent(i)}
          >
            <span>
              {i === current && <span onAnimationEnd={() => !still && setCurrent((i + 1) % flagships.length)} />}
            </span>
          </button>
        ))}
        {!still && (
          <button type="button" className="news-pause" aria-label={paused ? "resume" : "pause"} onClick={() => setPaused(!paused)}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <path d={paused ? "M3 1l8 5-8 5z" : "M2 1h3v10H2zM7 1h3v10H7z"} />
            </svg>
          </button>
        )}
      </div>
    </motion.section>
  );
}
