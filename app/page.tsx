// app/page.tsx — Main menu (/)
// The menu itself is components/main-menu/MainMenu.tsx, placed in the layout so that
// it can slide out when another page opens. This page only adds the metadata.

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rabih Siddiqui",
  description:
    "Cognitive Scientist and product-focused developer. Designing and building thoughtful interfaces.",
  alternates: {
    canonical: "https://rabih.app",
  },
};

export default function HomePage() {
  return null;
}
