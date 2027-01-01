// components/projects/FlagshipArt.tsx
// Key art of a flagship game. A game without art gets a gradient in its colour with its title.

import Image from "next/image";
import type { Project } from "@/lib/data";

export default function FlagshipArt({ project, sizes }: { project: Project; sizes: string }) {
  const art = project.flagship?.art;
  if (art) return <Image src={art} alt="" fill sizes={sizes} className="flagship-image" />;

  return (
    <span className="flagship-blank" style={{ "--game": project.color } as React.CSSProperties} aria-hidden="true">
      {project.nameUpper}
    </span>
  );
}
