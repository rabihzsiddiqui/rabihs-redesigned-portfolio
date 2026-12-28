"use client";

// components/projects/CategoryCard.tsx
// Level-1 category selection card for the /projects two-level browser.
//
// Wide: a tall colour tile with the icon as artwork and a name plate below.
// Mobile: the same tile laid on its side. Styles are in globals.css (.tile).

import { motion, type Variants } from "framer-motion";

// ── Category icons ───────────────────────────────────────────────────────────

function ToolsIcon() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Hex nut — regular hexagon r=22 */}
      <polygon
        points="54,32 43,51 21,51 10,32 21,13 43,13"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Inner bolt circle */}
      <circle cx="32" cy="32" r="9" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function ExperimentsIcon() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Flask body */}
      <path
        d="M26 14 L26 30 L14 52 C12.5 55 14.5 58 18 58 L46 58 C49.5 58 51.5 55 50 52 L38 30 L38 14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Neck cap */}
      <line x1="23" y1="14" x2="41" y2="14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      {/* Bubbles */}
      <circle cx="28" cy="46" r="2.5" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="36" cy="40" r="1.8" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="33" cy="50" r="1.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function ResearchIcon() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Left page */}
      <path
        d="M32 16 C26 14 16 15 12 18 L12 48 C16 46 26 45 32 47 Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Right page */}
      <path
        d="M32 16 C38 14 48 15 52 18 L52 48 C48 46 38 45 32 47 Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Spine */}
      <line x1="32" y1="16" x2="32" y2="47" stroke="currentColor" strokeWidth="1.5" />
      {/* Left text lines */}
      <line x1="17" y1="24" x2="27" y2="23" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <line x1="17" y1="29" x2="27" y2="28" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <line x1="17" y1="34" x2="27" y2="33" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      {/* Right text lines */}
      <line x1="37" y1="23" x2="47" y2="24" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <line x1="37" y1="28" x2="47" y2="29" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <line x1="37" y1="33" x2="47" y2="34" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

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

const ICONS: Record<CategoryId, React.ReactNode> = {
  tools:       <ToolsIcon />,
  experiments: <ExperimentsIcon />,
  research:    <ResearchIcon />,
};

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
      <span className="tile-art">{ICONS[category.id]}</span>
      <span className="tile-plate">
        <span className="tile-name">{category.name}</span>
        <span className="tile-note">{category.subtitle}</span>
        <span className="tile-count">{category.count} projects</span>
      </span>
      {category.badge && <span className="tile-badge">{category.badge}</span>}
    </motion.button>
  );
}
