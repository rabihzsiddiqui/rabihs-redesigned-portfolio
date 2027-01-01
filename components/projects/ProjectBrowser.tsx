"use client";

// components/projects/ProjectBrowser.tsx
// Two-level Overwatch-style project browser.
//
// Level 1 (default): the flagship games as wide cards with key art, and below them
// 3 category cards: TOOLS / EXPERIMENTS / RESEARCH.
// Level 2 (after click): project cards for the selected category.
//
// Transitions: AnimatePresence mode="wait" — Level 1 fades+scales out,
// Level 2 fades+slides in with staggered card entrance. Coming from the menu, the
// camera behind the page tilts up, so the categories come down into view with it.
// Whatever is being looked at lends its colour to the monitor in the scene behind,
// and the LED strip around that monitor lights the wall with it.
//
// ESC from Level 2 → Level 1. ESC from Level 1 → router.push("/").
// Below 960px: Level 1 is a stacked list that scrolls down; Level 2 is a horizontal scroll.

import { useState, useEffect, useCallback, type UIEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { flagships, projects } from "@/lib/data";
import { setSceneTone } from "@/lib/sceneFocus";
import { useIsMobile, useMediaQuery } from "@/lib/useMediaQuery";
import { useSceneTone } from "@/components/background/SceneTone";
import CategoryCard, { CATEGORY_DEFS, type CategoryId } from "./CategoryCard";
import FlagshipCard from "./FlagshipCard";
import ProjectCard, { cardEnterVariant } from "./ProjectCard";
import BackButton from "@/components/layout/BackButton";
import PageTitle from "@/components/ui/PageTitle";

// ── Project slug groups ────────────────────────────────────────────────────────

const TOOLS_SLUGS       = ["audora", "compresso", "screen", "dark", "pomodoro", "scribe"];
const EXPERIMENTS_SLUGS = ["nura", "kira", "spectra", "nyra"];
const RESEARCH_SLUGS    = ["restaurant-rating-analysis", "visa"];

const BADGES: Record<string, string> = {};

const HIGHLIGHT_SLUGS = new Set(["nura", "kira"]);

// ── Animation variants ─────────────────────────────────────────────────────────

// Wrapper for Level 1 (flagships and categories)
const level1Variants: Variants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.2, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    transition: { duration: 0.22, ease: "easeIn" },
  },
};

// Stagger container inside Level 1. The first time, it leaves the camera a head start.
const categoryRowVariants: Variants = {
  initial: {},
  animate: (arriving: boolean) => ({ transition: { staggerChildren: arriving ? 0.08 : 0.1, delayChildren: arriving ? 0.32 : 0.05 } }),
  exit:    { transition: { staggerChildren: 0.05, staggerDirection: -1 } },
};

// Wrapper for Level 2 (project grid)
const level2Variants: Variants = {
  initial: { opacity: 0, y: 18 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: -12,
    transition: { duration: 0.22, ease: "easeIn" },
  },
};

// Stagger container for project cards
const projectRowVariants: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.07, delayChildren: 0.08 } },
};

// Transparent stagger pass-through for the TOOLS stacked column.
// The column itself has no visual animation — it just re-staggers its children
// after the parent row counts it as index 3 (delay ≈ 0.29s).
const toolsStackColVariants: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.07 } },
};

// ── Sub-components ────────────────────────────────────────────────────────────

function CategoryGrid({
  onSelect,
  isMobile,
  arriving,
}: {
  onSelect: (id: CategoryId) => void;
  isMobile: boolean;
  /** True until a category has been opened: the page was just entered */
  arriving: boolean;
}) {
  return (
    <motion.div
      key="level1"
      variants={level1Variants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="project-menu page-scroll"
    >
      <motion.div className="project-row" variants={categoryRowVariants} custom={arriving}>
        {flagships.map((project) => (
          <FlagshipCard key={project.slug} project={project} arriving={arriving} />
        ))}
      </motion.div>

      <motion.div className="project-row" variants={categoryRowVariants} custom={arriving}>
        {CATEGORY_DEFS.map((cat) => (
          <CategoryCard
            key={cat.id}
            category={cat}
            onClick={() => onSelect(cat.id)}
            isMobile={isMobile}
            arriving={arriving}
          />
        ))}
      </motion.div>
    </motion.div>
  );
}

/** Nothing hovers on a phone. There the scene takes the colour of the card in the middle of the row. */
function followRow(e: UIEvent<HTMLElement>) {
  const row = e.currentTarget.getBoundingClientRect();
  const middle = row.left + row.width / 2;
  for (const card of e.currentTarget.querySelectorAll<HTMLElement>("[data-tone]")) {
    const { left, right, width } = card.getBoundingClientRect();
    // Small cards stand side by side, so none of them is the one being looked at
    if (left <= middle && middle <= right && width > row.width / 2) setSceneTone(card.dataset.tone!);
  }
}

function ProjectGrid({
  category,
  isMobile,
}: {
  category: CategoryId;
  isMobile: boolean;
}) {
  const toolsProjects       = TOOLS_SLUGS.map((s) => projects.find((p) => p.slug === s)!).filter(Boolean);
  const experimentProjects  = EXPERIMENTS_SLUGS.map((s) => projects.find((p) => p.slug === s)!).filter(Boolean);
  const researchProjects    = RESEARCH_SLUGS.map((s) => projects.find((p) => p.slug === s)!).filter(Boolean);

  // Mobile: horizontal scroll for all categories
  if (isMobile) {
    const mobileProjects =
      category === "tools"       ? toolsProjects :
      category === "experiments" ? experimentProjects :
                                   researchProjects;

    return (
      <motion.div
        key={`level2-${category}`}
        variants={level2Variants}
        initial="initial"
        animate="animate"
        exit="exit"
        onScroll={followRow}
        style={{
          display: "flex",
          gap: 12,
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          WebkitOverflowScrolling: "touch",
          padding: "8px 4px 12px",
          scrollbarWidth: "thin",
          scrollbarColor: "rgba(255,255,255,0.06) transparent",
          width: "100%",
        }}
      >
        {mobileProjects.map((project) => (
          <ProjectCard
            key={project.slug}
            project={project}
            cardHeight={350}
            badge={BADGES[project.slug]}
            highlight={HIGHLIGHT_SLUGS.has(project.slug)}
          />
        ))}
      </motion.div>
    );
  }

  // Desktop: structured grid per category
  if (category === "tools") {
    // Stacked column dimensions:
    //   rest  120px  hover  200px  height  164px
    // Main 4 cards: 340px tall (default 150/248 widths).
    // Stack column is pre-sized to the hover width so layout never shifts.
    const STACK_HOVER_W = 200;

    return (
      <motion.div
        key="level2-tools"
        variants={level2Variants}
        initial="initial"
        animate="animate"
        exit="exit"
        style={{ display: "flex", justifyContent: "center" }}
      >
        {/* Single horizontal row: 4 full-height cards + right-side stack */}
        <motion.div
          variants={projectRowVariants}
          initial="initial"
          animate="animate"
          style={{ display: "flex", gap: 10, alignItems: "center" }}
        >
          {/* Main 4 — indices 0, 1, 2, 3 in the stagger */}
          {toolsProjects.slice(0, 4).map((project) => (
            <motion.div key={project.slug} variants={cardEnterVariant}>
              <ProjectCard project={project} cardHeight={340} hoverHeight={420} />
            </motion.div>
          ))}

          {/* Stacked column — index 4 in the stagger, re-staggers its two children */}
          <motion.div
            variants={toolsStackColVariants}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              width: STACK_HOVER_W,
              flexShrink: 0,
            }}
          >
            {toolsProjects.slice(4).map((project) => (
              <motion.div key={project.slug} variants={cardEnterVariant}>
                <ProjectCard
                  project={project}
                  cardHeight={164}
                  hoverHeight={286}
                  restWidth={STACK_HOVER_W}
                  hoverWidth={STACK_HOVER_W}
                />
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </motion.div>
    );
  }

  if (category === "experiments") {
    return (
      <motion.div
        key="level2-experiments"
        variants={level2Variants}
        initial="initial"
        animate="animate"
        exit="exit"
        style={{ display: "flex", justifyContent: "center" }}
      >
        <motion.div
          variants={projectRowVariants}
          initial="initial"
          animate="animate"
          style={{ display: "flex", gap: 10, alignItems: "center" }}
        >
          {experimentProjects.map((project) => (
            <motion.div key={project.slug} variants={cardEnterVariant}>
              <ProjectCard
                project={project}
                cardHeight={320}
                hoverHeight={400}
                badge={BADGES[project.slug]}
                highlight={HIGHLIGHT_SLUGS.has(project.slug)}
              />
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
    );
  }

  // research
  return (
    <motion.div
      key="level2-research"
      variants={level2Variants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{ display: "flex", justifyContent: "center" }}
    >
      <motion.div
        variants={projectRowVariants}
        initial="initial"
        animate="animate"
        style={{ display: "flex", gap: 10, alignItems: "center" }}
      >
        {researchProjects.map((project) => (
          <motion.div key={project.slug} variants={cardEnterVariant}>
            <ProjectCard project={project} cardHeight={320} hoverHeight={400} />
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────────

const VALID_CATEGORIES: CategoryId[] = ["tools", "experiments", "research"];

export default function ProjectBrowser() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") as CategoryId | null;
  const [selected, setSelected] = useState<CategoryId | null>(
    initialCategory && VALID_CATEGORIES.includes(initialCategory) ? initialCategory : null
  );
  const [arriving, setArriving] = useState(true);
  const router = useRouter();
  const isMobile = useIsMobile();
  // The full card row is about 900px wide. Below that it becomes a swipeable row.
  const scrollCards = useMediaQuery("(max-width: 959px)");

  const handleBack = useCallback(() => {
    setArriving(false);
    setSelected(null);
  }, []);

  // ESC key: Level 2 → Level 1, Level 1 → home
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selected) {
        handleBack();
      } else {
        router.push("/");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selected, handleBack, router]);

  const selectedCat = CATEGORY_DEFS.find((c) => c.id === selected);

  // Colour for the scene: the card under the pointer or in focus, else the open category
  const openTone = selectedCat?.color ?? null;
  useSceneTone(openTone);
  const showTone = (target: EventTarget) =>
    setSceneTone((target as Element).closest<HTMLElement>("[data-tone]")?.dataset.tone ?? openTone);
  const restTone = () => setSceneTone(openTone);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      {/* ── Header ──────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 20, marginBottom: isMobile ? 16 : 0 }}>
        <PageTitle>PROJECTS</PageTitle>

        {/* Breadcrumb or count — animated transition */}
        <div
          style={{
            paddingBottom: "clamp(4px, 1vw, 10px)",
            display: "flex",
            alignItems: "center",
            gap: 6,
            overflow: "hidden",
          }}
        >
          <AnimatePresence mode="wait">
            {selected && selectedCat ? (
              <motion.div
                key={selected}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.2 }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontFamily: "var(--font-dm-sans)",
                  fontSize: 14,
                  letterSpacing: "0.03em",
                }}
              >
                <span style={{ color: "var(--text-dim)" }}>›</span>
                <span style={{ color: selectedCat.color }}>{selectedCat.name}</span>
              </motion.div>
            ) : (
              <motion.div
                key="count"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                style={{
                  fontFamily: "var(--font-dm-sans)",
                  fontSize: 14,
                  color: "var(--text-dim)",
                  letterSpacing: "0.03em",
                }}
              >
                {projects.length} PROJECTS
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Content area ────────────────────────────────────── */}
      <div
        onPointerOver={(e) => e.pointerType !== "touch" && showTone(e.target)}
        onPointerLeave={(e) => e.pointerType !== "touch" && restTone()}
        onFocus={(e) => showTone(e.target)}
        onBlur={restTone}
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 0,
          overflow: scrollCards ? "hidden" : undefined,
        }}
      >
        <AnimatePresence mode="wait">
          {!selected ? (
            <CategoryGrid key="categories" onSelect={setSelected} isMobile={scrollCards} arriving={arriving} />
          ) : (
            <ProjectGrid key={`projects-${selected}`} category={selected} isMobile={scrollCards} />
          )}
        </AnimatePresence>
      </div>

      {/* ── Footer ──────────────────────────────────────────── */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        {selected ? (
          <BackButton onClick={handleBack} />
        ) : (
          <BackButton href="/" />
        )}
      </div>
    </div>
  );
}
