"use client";

// components/projects/ProjectLine.tsx
// A project as one line of the list that a category opens in narrow windows.
//
// Its neon sign on the left, name, kind and description beside it. Nothing is hidden
// behind a hover or a swipe. Styles are in globals.css (.line).

import Link from "next/link";
import { motion } from "framer-motion";
import type { Project } from "@/lib/data";
import { PROJECT_ICONS, cardEnterVariant } from "./ProjectCard";

const MotionLink = motion.create(Link);

export default function ProjectLine({ project, isNew }: { project: Project; isNew: boolean }) {
  return (
    <MotionLink
      href={`/projects/${project.slug}`}
      className="line"
      data-tone={project.color}
      variants={cardEnterVariant}
      style={{ "--sign": project.color } as React.CSSProperties}
    >
      <span className="line-art">
        <span className="card-sign">{PROJECT_ICONS[project.slug]}</span>
        {isNew && <span className="tile-badge">NEW</span>}
      </span>
      <span className="line-plate">
        <span className="line-name">{project.nameUpper}</span>
        <span className="line-kind">{project.category}</span>
        <span className="line-note">{project.shortDescription}</span>
      </span>
    </MotionLink>
  );
}
