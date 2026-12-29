"use client";

// components/ui/PageTitle.tsx
// The big slanted title at the top of a page. Slides in like the items of the main menu.

import { motion } from "framer-motion";
import { slideInItem } from "@/lib/animations";

export default function PageTitle({ children }: { children: string }) {
  return (
    <motion.h1 className="page-title" variants={slideInItem} initial="initial" animate="animate">
      {children}
    </motion.h1>
  );
}
