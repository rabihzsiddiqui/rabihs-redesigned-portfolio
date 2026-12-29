// app/career/page.tsx
// Career page (/career)
// Server component: reads searchParams and passes the active tab to the client component.
// JSON-LD Person schema injected here for SEO.

import type { Metadata } from "next";
import CareerContent from "./CareerContent";
import { identity, education } from "@/lib/data";

export const metadata: Metadata = {
  title: "Career",
  description:
    "Project Coordinator at Astreya, on assignment at Meta, and front-end developer. Job, experience, and toolkit.",
  alternates: {
    canonical: "https://rabih.app/career",
  },
  openGraph: {
    title: "Career | Rabih Siddiqui",
    description:
      "Project Coordinator at Astreya, on assignment at Meta, and front-end developer. Job, experience, and toolkit.",
    url: "https://rabih.app/career",
  },
};

type ValidTab = "OVERVIEW" | "EXPERIENCE" | "TOOLKIT";
const VALID_TABS = new Set<ValidTab>(["OVERVIEW", "EXPERIENCE", "TOOLKIT"]);

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: identity.name,
  url: "https://rabih.app",
  jobTitle: identity.title,
  description: identity.bio,
  email: identity.email,
  sameAs: [identity.github, identity.linkedin],
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: education.school,
    address: { "@type": "PostalAddress", addressLocality: education.location },
  },
  knowsAbout: [
    "Cognitive Science",
    "UX Research",
    "Product Testing",
    "TypeScript",
    "Next.js",
    "User Experience Design",
  ],
};

export default async function CareerPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const rawTab = (params.tab ?? "").toUpperCase();
  const initialTab: ValidTab = VALID_TABS.has(rawTab as ValidTab)
    ? (rawTab as ValidTab)
    : "OVERVIEW";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CareerContent initialTab={initialTab} />
    </>
  );
}
