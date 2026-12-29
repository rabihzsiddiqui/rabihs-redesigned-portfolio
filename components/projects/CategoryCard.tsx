"use client";

// components/projects/CategoryCard.tsx
// Level-1 category selection card for the /projects two-level browser.
//
// Wide: a tall tile with artwork from the desk scene and a name plate below.
// Mobile: the same tile laid on its side. Styles are in globals.css (.tile).

import Image from "next/image";
import { motion, type Variants } from "framer-motion";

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
  { id: "experiments", name: "EXPERIMENTS", subtitle: "Prototypes in active development",    count: 5, color: "#a78bfa", badge: "NEW" },
  { id: "research",    name: "RESEARCH",    subtitle: "Academic and conceptual design work", count: 2, color: "#fbbf24" },
];

// ── Variant used by parent stagger ───────────────────────────────────────────

export const categoryCardVariant: Variants = {
  initial: { opacity: 0, y: 28, scale: 0.94 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: "easeOut" },
  },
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
}

export default function CategoryCard({ category, onClick, isMobile = false }: CategoryCardProps) {
  return (
    <motion.button
      type="button"
      className="tile"
      variants={categoryCardVariant}
      aria-label={`${category.name}, ${category.count} projects`}
      onClick={onClick}
      whileHover={{ scale: isMobile ? 1 : 1.03 }}
      transition={{ type: "spring", stiffness: 300, damping: 26 }}
      style={{ "--tile": category.color } as React.CSSProperties}
    >
      <span className="tile-art">
        <Image src={`/desk/${category.id}.webp`} alt="" fill sizes="(max-width: 767px) 124px, 400px" />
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
