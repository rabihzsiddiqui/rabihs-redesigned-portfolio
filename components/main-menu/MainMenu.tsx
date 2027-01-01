"use client";

// components/main-menu/MainMenu.tsx
// The main menu: PROJECTS, CAREER, ABOUT, the outside links and the flagship news card.
//
// It sits in the layout instead of in the page, so that it can slide out of the way
// while the camera moves on and the next page slides in.

import { usePathname } from "next/navigation";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import FlagshipNews from "./FlagshipNews";
import MainNav from "./MainNav";
import SecondaryNav from "./SecondaryNav";

const menuVariants: Variants = {
  exit: { opacity: 0, x: -48, pointerEvents: "none", transition: { duration: 0.24, ease: "easeIn", pointerEvents: { duration: 0 } } },
};

export default function MainMenu() {
  const open = usePathname() === "/";

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="menu" className="menu" variants={menuVariants} exit="exit">
          {/* Only for screen readers: gives the page its heading */}
          <h1 className="sr-only">Rabih Siddiqui, Portfolio</h1>

          <div>
            <MainNav />
            <SecondaryNav />
          </div>
          <FlagshipNews />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
