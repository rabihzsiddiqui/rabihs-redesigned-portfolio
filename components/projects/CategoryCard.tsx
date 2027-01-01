"use client";

// components/projects/CategoryCard.tsx
// Level-1 category selection card for the /projects two-level browser.
//
// A tile with artwork from the desk scene on the left and its name beside it.
// Three in a row below the flagship games, stacked when narrow. Styles are in globals.css (.tile).

import Image, { type StaticImageData } from "next/image";
import { motion, type Variants } from "framer-motion";
import experimentsArt from "@/public/desk/experiments.webp";
import researchArt from "@/public/desk/research.webp";
import toolsArt from "@/public/desk/tools.webp";

// ── Category data ─────────────────────────────────────────────────────────────

export type CategoryId = "tools" | "experiments" | "research";

export interface CategoryDef {
  id: CategoryId;
  name: string;
  subtitle: string;
  count: number;
  color: string;
  badge?: string;
}

export const CATEGORY_DEFS: CategoryDef[] = [
  { id: "tools",       name: "TOOLS",       subtitle: "Simple, browser-based utilities",    count: 6, color: "#4fa8ff" },
  { id: "experiments", name: "EXPERIMENTS", subtitle: "Prototypes in active development",    count: 4, color: "#a78bfa", badge: "NEW" },
  { id: "research",    name: "RESEARCH",    subtitle: "Academic and conceptual design work", count: 2, color: "#fbbf24" },
];

const ART: Record<CategoryId, StaticImageData> = { tools: toolsArt, experiments: experimentsArt, research: researchArt };

// ── Variant used by parent stagger ───────────────────────────────────────────

export const categoryCardVariant: Variants = {
  // On arrival the tiles sink into place, the way things do when a camera tilts up
  initial: (arriving: boolean) => (arriving ? { opacity: 0, y: -48, scale: 1 } : { opacity: 0, y: 28, scale: 0.94 }),
  animate: (arriving: boolean) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: arriving ? { duration: 0.75, ease: [0.16, 0.84, 0.3, 1] } : { duration: 0.5, ease: "easeOut" },
  }),
  exit: {
    opacity: 0,
    y: -14,
    scale: 0.96,
    transition: { duration: 0.22, ease: "easeIn" },
  },
};

// ── Component ─────────────────────────────────────────────────────────────────

interface CategoryCardProps {
  category: CategoryDef;
  onClick: () => void;
  isMobile?: boolean;
  /** The page was just entered, so the camera is still tilting up */
  arriving?: boolean;
}

export default function CategoryCard({ category, onClick, isMobile = false, arriving = false }: CategoryCardProps) {
  return (
    <motion.button
      type="button"
      className="tile"
      data-tone={category.color}
      variants={categoryCardVariant}
      custom={arriving}
      aria-label={`${category.name}, ${category.count} projects`}
      onClick={onClick}
      whileHover={{ scale: isMobile ? 1 : 1.03 }}
      transition={{ type: "spring", stiffness: 300, damping: 26 }}
      style={{ "--tile": category.color } as React.CSSProperties}
    >
      <span className="tile-art">
        <Image src={ART[category.id]} alt="" fill placeholder="blur" sizes="(max-width: 959px) 124px, 260px" />
      </span>
      <span className="tile-plate">
        <span className="tile-name">{category.name}</span>
        <span className="tile-note">{category.subtitle}</span>
        <span className="tile-count">{category.count} projects</span>
      </span>
      {category.badge && <span className="tile-badge">{category.badge}</span>}
    </motion.button>
  );
}
