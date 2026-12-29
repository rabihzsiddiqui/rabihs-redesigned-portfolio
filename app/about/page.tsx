// app/about/page.tsx
// About page (/about): why the site looks the way it does. The words are in lib/about.ts.

import type { Metadata } from "next";
import AboutStory from "./AboutStory";

const description = "Why my portfolio looks and moves like the Overwatch menu.";

export const metadata: Metadata = {
  title: "About",
  description,
  alternates: {
    canonical: "https://rabih.app/about",
  },
  openGraph: {
    title: "About | Rabih Siddiqui",
    description,
    url: "https://rabih.app/about",
  },
};

export default function AboutPage() {
  return <AboutStory />;
}
