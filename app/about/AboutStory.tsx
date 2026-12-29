"use client";

// app/about/AboutStory.tsx
// The story behind the look of the site, told in that look: what people say sits on
// slanted plates, the answers follow, and all of it slides in one piece after another.
// In wide windows the camera moves in on the desk, where the laptop shows the design of
// this site and the monitor shows the result.

import Link from "next/link";
import { motion } from "framer-motion";
import BackButton from "@/components/layout/BackButton";
import PageTitle from "@/components/ui/PageTitle";
import { siteStory } from "@/lib/about";
import { slideInItem } from "@/lib/animations";

const PADDING = "clamp(20px, 4vw, 48px)";

const story = {
  initial: {},
  animate: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } },
};

export default function AboutStory() {
  const [before, games, after] = siteStory.answer;

  return (
    <div className="flex flex-col h-full" style={{ padding: `28px ${PADDING} 20px` }}>
      <PageTitle>ABOUT</PageTitle>

      {/* As wide as the window, so nothing is cut off while it slides in */}
      <div
        className="page-scroll flex-1"
        style={{ overflowY: "auto", minHeight: 0, margin: `0 calc(-1 * ${PADDING})`, padding: `0 ${PADDING}` }}
      >
        <motion.div className="story" initial="initial" animate="animate" variants={story}>
          <motion.h2 className="said" variants={slideInItem}>
            <span>&ldquo;{siteStory.quote[0]}</span> <span>{siteStory.quote[1]}&rdquo;</span>
          </motion.h2>
          <motion.p variants={slideInItem}>{siteStory.people}</motion.p>
          <motion.p variants={slideInItem}>{siteStory.reason}</motion.p>

          <motion.h2 className="said is-minor" variants={slideInItem}>
            &ldquo;{siteStory.question}&rdquo;
          </motion.h2>
          <motion.p variants={slideInItem}>
            {before}
            <Link href="/projects?category=experiments">{games}</Link>
            {after}
          </motion.p>
          <motion.p variants={slideInItem}>{siteStory.point}</motion.p>
        </motion.div>
      </div>

      <div className="flex justify-end" style={{ paddingTop: 12 }}>
        <BackButton href="/" escKey />
      </div>
    </div>
  );
}
