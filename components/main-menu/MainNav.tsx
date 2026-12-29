"use client";

// components/main-menu/MainNav.tsx
// Primary navigation for the main menu: PROJECTS, CAREER and ABOUT.
//
// Highlighting an item, by mouse or keyboard, fills an orange plate behind it
// and tells the 3D desk to move the camera and change the main monitor.

import Link from "next/link";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { slideInItem } from "@/lib/animations";
import { setSceneFocus } from "@/lib/sceneFocus";

const NAV_ITEMS = [
  { label: "PROJECTS", href: "/projects", focus: "projects", minor: false },
  { label: "CAREER", href: "/career", focus: "career", minor: true },
  { label: "ABOUT", href: "/about", focus: "about", minor: true },
] as const;

const containerVariants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};

export default function MainNav() {
  // Leaving the menu clears the highlight
  useEffect(() => () => setSceneFocus(null), []);

  return (
    <nav aria-label="Main navigation">
      <motion.ul className="menu-list" initial="initial" animate="animate" variants={containerVariants}>
        {NAV_ITEMS.map((item) => (
          <motion.li key={item.label} variants={slideInItem}>
            <Link
              href={item.href}
              prefetch
              className={`menu-item ${item.minor ? "is-minor" : ""}`}
              onMouseEnter={() => setSceneFocus(item.focus)}
              onMouseLeave={() => setSceneFocus(null)}
              onFocus={() => setSceneFocus(item.focus)}
              onBlur={() => setSceneFocus(null)}
            >
              {item.label}
            </Link>
          </motion.li>
        ))}
      </motion.ul>
    </nav>
  );
}
