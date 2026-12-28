"use client";

// components/main-menu/SecondaryNav.tsx
// External links row below primary nav: GITHUB, LINKEDIN, RESUME.
//
// Entrance: stagger starting at 0.3s with 0.05s between items.
// This matches the prototype timing: first secondary link at 0.3s, last at 0.4s.

import { motion } from "framer-motion";
import { slideInItem } from "@/lib/animations";
import { identity } from "@/lib/data";

const LINKS = [
  { label: "GITHUB", href: identity.github },
  { label: "LINKEDIN", href: identity.linkedin },
  { label: "RESUME", href: "/Rabih_Siddiqui_Resume.pdf" },
];

// Stagger container — secondary links.
// delayChildren: 0.3 gives the visual pause after primary items enter.
const containerVariants = {
  initial: {},
  animate: {
    transition: { staggerChildren: 0.05, delayChildren: 0.3 },
  },
};

export default function SecondaryNav() {
  return (
    <motion.div className="menu-links" initial="initial" animate="animate" variants={containerVariants}>
      {LINKS.map((link) => (
        <motion.a
          key={link.label}
          className="menu-link"
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          variants={slideInItem}
        >
          {link.label}
        </motion.a>
      ))}
    </motion.div>
  );
}
