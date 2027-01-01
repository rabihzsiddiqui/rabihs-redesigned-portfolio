// app/projects/page.tsx — Project selection (/projects)
// Full viewport. Background is blurred (handled by BackgroundController).
// Layout: top-left title + count, center card grid, back button bottom-right
// (beside the title in narrow windows). Styles are in globals.css (.project-page).

import { Suspense } from "react";
import type { Metadata } from "next";
import ProjectBrowser from "@/components/projects/ProjectBrowser";

export const metadata: Metadata = {
  title: "Projects",
  description: "A selection of games, tools, prototypes, and experiments.",
  alternates: {
    canonical: "https://rabih.app/projects",
  },
  openGraph: {
    title: "Projects | Rabih Siddiqui",
    description: "A selection of games, tools, prototypes, and experiments.",
    url: "https://rabih.app/projects",
  },
};

export default function ProjectsPage() {
  return (
    <div className="project-page flex flex-col h-full">
      <Suspense>
        <ProjectBrowser />
      </Suspense>
    </div>
  );
}
