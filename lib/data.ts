// lib/data.ts
// ============================================================
// All portfolio data for rabih.app
// This file is the single source of truth for content.
// Update entries here and they propagate across the site.
// ============================================================

// ── Site Identity ──────────────────────────────────────────

export const identity = {
  name: "Rabih Siddiqui",
  domain: "rabih.app",
  // 5.0 is the 3D desk redesign. The decimal goes up with every round of smaller changes.
  version: "5.12",
  email: "rabihzsiddiqui@gmail.com",
  title: "Project Coordinator / Front-End Developer",
  shortTitle: "Cognitive Science & UX",
  bio: "Project Coordinator at Astreya, on assignment at Meta, and front-end developer. Cognitive Science graduate from UC San Diego with product testing and user research experience at Google and Meta.",
  status: "Open to opportunities",
  github: "https://github.com/rabihzsiddiqui",
  linkedin: "https://www.linkedin.com/in/rabihsiddiqui/",
  location: "California",
  timezone: "PST",
};

// ── About Page ─────────────────────────────────────────────

export const about = {
  background: [
    "I'm a UC San Diego graduate with a degree in Cognitive Science, interested in the space where design, psychology, and engineering meet. I enjoy building clean, thoughtful interfaces and understanding how people actually use the things we create.",
    "I also build on my own time. I've shipped 14 projects independently. I plan each build as a list of prompts, keep the rules and handoff notes written down, and test every build by hand.",
  ],
  building: "Nyra, an AI fairy companion device, and three browser games: Fowler Momentum, Peak Fowler, and Tactical RPG.",
};

// ── Experience ─────────────────────────────────────────────

export interface Experience {
  role: string;
  company: string;
  type: string; // "Voluntary" | "Freelance" | etc.
  period: string;
  location?: string;
  description: string;
  points?: string[]; // listed under the description on the Experience tab
  results?: { title: string; text: string }[]; // shown on the Career overview
  tags: string[];
}

// The first entry is the current job. The Career page opens with it.
export const experiences: Experience[] = [
  {
    role: "Project Coordinator I",
    company: "Astreya",
    type: "On assignment at Meta",
    period: "Oct 2026 - Present",
    location: "Fremont, CA",
    description:
      "Coordinate physical access, on-site technician, shipping, and hardware-replacement requests for network infrastructure at third-party data centers across North America and international regions.",
    points: [
      "Submit and track requests through dozens of providers' customer portals and email processes, verifying every room, visitor, and time window before submission.",
      "Completed 300 tickets before finishing training, including types training had not covered yet. Triage against response-time targets, escalate urgent issues, and work with engineering teams and vendors to resolve blockers.",
      "Adapted quickly to hotline calls, working out what each caller needs and how best to help.",
      "Created tools and automations to ease the coordinator workload.",
      "Built an interactive onboarding guide, a web app with step-by-step walkthroughs, to help new coordinators learn the request process. Recognized by a manager.",
    ],
    results: [
      {
        title: "300 tickets",
        text: "Completed before finishing training, including types training had not covered yet.",
      },
      {
        title: "Tools and automations",
        text: "Created to ease the coordinator workload.",
      },
      {
        title: "Onboarding guide",
        text: "A step-by-step web app for new coordinators. Recognized by a manager.",
      },
    ],
    tags: ["Project Coordination", "Data Centers", "Triage", "Vendor Management"],
  },
  {
    role: "Trusted Tester",
    company: "Google",
    type: "Voluntary",
    period: "Sept 2021 - Present",
    description:
      "Test pre-release Google hardware and software before public launch. Completed 70+ feedback surveys and joined two product review calls with UX researchers.",
    tags: ["Product Testing", "Hardware", "Software", "Usability"],
  },
  {
    role: "User Research Participant",
    company: "Google",
    type: "Paid research",
    period: "Nov 2023 - Present",
    description:
      "Brought in for paid research sessions on upcoming Google products. Evaluate prototypes and share usability feedback with UX teams.",
    tags: ["UX Research", "Prototype Testing", "Usability"],
  },
  {
    role: "User Research Participant",
    company: "Meta Reality Labs",
    type: "Paid research",
    period: "Mar 2025 - Present",
    description:
      "Paid research studies on upcoming Meta Quest features. Invited to Meta's AR/VR User Research Community based on feedback.",
    tags: ["UX Research", "AR/VR", "Meta Quest"],
  },
  {
    role: "VR Prototype QA",
    company: "KIWI design",
    type: "Freelance",
    period: "Dec 2020 - Aug 2024",
    description:
      "Tested 15 VR accessory prototypes over nearly four years with R&D and product teams, across several development cycles.",
    tags: ["VR/XR", "Hardware QA", "Prototype Testing"],
  },
];

// ── Education ──────────────────────────────────────────────

export const education = {
  school: "University of California, San Diego",
  degree: "B.S. Cognitive Science",
  year: "Class of 2024",
  location: "San Diego, CA",
  status: "Graduated",
  description:
    "Coursework: Data Science in Practice, Computational Thinking, Statistical Analysis, Research Methods, Cognitive Consequences of Technology.",
};

// ── Toolkit ────────────────────────────────────────────────

export interface ToolCategory {
  name: string;
  tools: { name: string; level: string }[];
}

export const toolkit: ToolCategory[] = [
  {
    name: "LANGUAGES",
    tools: [
      { name: "TypeScript", level: "Primary" },
      { name: "JavaScript", level: "Primary" },
      { name: "Python", level: "Proficient" },
      { name: "Java", level: "Proficient" },
      { name: "HTML/CSS", level: "Daily driver" },
      { name: "GLSL", level: "Shaders" },
      { name: "R", level: "Familiar" },
    ],
  },
  {
    name: "FRAMEWORKS & LIBRARIES",
    tools: [
      { name: "React", level: "Primary" },
      { name: "Next.js", level: "Primary" },
      { name: "Tailwind CSS", level: "Daily driver" },
      { name: "Three.js", level: "3D graphics" },
      { name: "Dexie.js", level: "Local storage" },
      { name: "pandas", level: "Data analysis" },
    ],
  },
  {
    name: "DEVELOPER TOOLS",
    tools: [
      { name: "Git", level: "Daily" },
      { name: "VS Code", level: "Editor" },
      { name: "Vite", level: "Build tool" },
      { name: "Vitest", level: "Testing" },
      { name: "Vercel", level: "Hosting" },
      { name: "Figma", level: "Design" },
      { name: "ESP-IDF", level: "Firmware" },
    ],
  },
  {
    name: "AI TOOLS",
    tools: [
      { name: "Claude Code", level: "Coding agent" },
      { name: "OpenAI Codex", level: "Coding agent" },
      { name: "Stitch", level: "UI design" },
      { name: "Antigravity", level: "Coding agent" },
    ],
  },
  {
    name: "FOCUS AREAS",
    tools: [
      { name: "Front-End Development", level: "" },
      { name: "AI-Assisted Development", level: "" },
      { name: "Prompt Engineering", level: "" },
      { name: "WCAG Accessibility", level: "" },
      { name: "Progressive Web Apps", level: "" },
    ],
  },
  {
    name: "RESEARCH & TESTING",
    tools: [
      { name: "Product Testing", level: "Core skill" },
      { name: "UX Research", level: "Core skill" },
      { name: "Research Design", level: "Proficient" },
      { name: "Usability Testing", level: "Proficient" },
    ],
  },
];

// ── Projects ───────────────────────────────────────────────
//
// icon: describe the SVG concept for each project.
//       Claude Code should create simple, monoline, 48x48 SVG icons
//       based on these descriptions. No filled shapes, 1.5px stroke,
//       currentColor for stroke so they inherit the card's color state.
//
// All projects follow Rabih's naming convention: a capital R embedded
// in the project name (audoRa, compResso, scReen, etc.), except for
// "Nyra", "V.I.S.A", and the restaurant analysis project.

export interface Project {
  slug: string;
  name: string;         // display name, preserving original casing
  nameUpper: string;    // all-caps version for the card UI
  category: string;
  shortDescription: string; // one-line summary used in card previews
  description: string;
  year: string;
  tags: string[];
  color: string;        // accent color for card hover/glow
  iconDescription?: string; // flagships show key art instead of an icon
  liveUrl: string | null;
  sourceUrl: string | null;
  slidesUrl: string | null;
  flagship?: Flagship;  // set for the games that lead /projects and the menu's news card
}

export interface Flagship {
  art: string | null;   // key art, 16:9. Without it the card shows a gradient with the title.
  loop?: string;        // short silent clip that plays while the card is highlighted
  wip?: boolean;       // still being made: a WIP tag on the cards, a note on its page
  videos?: { src: string; poster: string; label: string }[]; // shown on the project's page
}

export const projects: Project[] = [
  {
    slug: "audora",
    name: "audoRa",
    nameUpper: "AUDORA",
    category: "AUDIO TOOL",
    shortDescription: "Pulls audio from any video file directly in the browser, no uploads.",
    description:
      "Browser-based audio extractor. Pulls audio from video files right in the browser using ffmpeg.wasm, so nothing gets uploaded anywhere. Supports common formats like MP4, WebM, MOV, and MKV, with options for bitrate, channels, and trimming before export.",
    year: "2025",
    tags: ["Next.js", "TypeScript", "ffmpeg.wasm", "Tailwind CSS"],
    color: "#00d4ff",
    iconDescription:
      "Waveform icon: three vertical bars of varying height representing an audio waveform, centered in the frame",
    liveUrl: "https://audora-audio.vercel.app/",
    sourceUrl: "https://github.com/rabihzsiddiqui/audora-audio-extractor",
    slidesUrl: null,
  },
  {
    slug: "compresso",
    name: "compResso",
    nameUpper: "COMPRESSO",
    category: "VIDEO TOOL",
    shortDescription: "Compresses video files in the browser with adjustable settings and local export.",
    description:
      "Browser-based video compressor. Compresses video files directly in the browser without sending them to a server. Lets users adjust compression settings, compare file size changes, and export a smaller file locally. Made to keep video compression quick, simple, and private.",
    year: "2025",
    tags: ["Next.js", "TypeScript", "ffmpeg.wasm", "Tailwind CSS"],
    color: "#a78bfa",
    iconDescription:
      "Compression icon: two arrows pointing inward toward a small rectangle, representing file size reduction",
    liveUrl: "https://compresso-beta.vercel.app/",
    sourceUrl: "https://github.com/rabihzsiddiqui/compResso",
    slidesUrl: null,
  },
  {
    slug: "screen",
    name: "scReen",
    nameUpper: "SCREEN",
    category: "DISPLAY TOOL",
    shortDescription: "Renders any two screens side by side at accurate physical scale for direct comparison.",
    description:
      "Browser-native display comparison tool that renders any two screens side by side at accurate physical scale. Choose from a preset library of phones, tablets, laptops, monitors, and TVs, or enter custom dimensions. Everything runs locally with no uploads and no tracking.",
    year: "2025",
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Vitest"],
    color: "#10b981",
    iconDescription:
      "Two rectangles of different sizes side by side, representing screen comparison. One larger (monitor), one smaller (phone).",
    liveUrl: "https://sc-reen.vercel.app/",
    sourceUrl: "https://github.com/rabihzsiddiqui/scReen",
    slidesUrl: null,
  },
  {
    slug: "pomodoro",
    name: "pomodoRo",
    nameUpper: "POMODORO",
    category: "PRODUCTIVITY",
    shortDescription: "A keyboard-driven Pomodoro timer with session tracking and browser notifications.",
    description:
      "Browser-native Pomodoro timer with configurable work and break cycles. Fully keyboard-driven with spacebar, skip, and reset controls. Includes a circular SVG countdown ring, session tracking via localStorage, optional audio chimes, browser notifications, and a dynamic favicon that updates with the timer state.",
    year: "2025",
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Vitest"],
    color: "#f472b6",
    iconDescription:
      "Circle with a clock hand at roughly 10 o'clock position, suggesting a countdown timer",
    liveUrl: "https://romodoro.vercel.app/",
    sourceUrl: "https://github.com/rabihzsiddiqui/pomo",
    slidesUrl: null,
  },
  {
    slug: "dark",
    name: "daRk",
    nameUpper: "DARK",
    category: "OLED TOOL",
    shortDescription: "Fullscreen pure black canvas with a moving pixel that keeps OLED screens refreshing without turning off.",
    description:
      "Browser-based OLED protection tool. Prevents burn-in without turning the screen off by displaying a fullscreen pure black canvas with a tiny moving pixel that keeps the display refreshing. Useful for media playback, ambient setups, or anyone running an OLED monitor.",
    year: "2026",
    tags: ["Next.js", "TypeScript", "Canvas API", "OLED"],
    color: "#6b7280",
    iconDescription:
      "A monitor outline (rounded rectangle, roughly 32x22 within the 48x48 viewBox, centered) with a small filled dot (~2px radius) positioned in the upper-right area of the screen interior. The dot represents the moving pixel that prevents OLED burn-in. A faint trail of 3 small dots with decreasing opacity (0.5, 0.3, 0.15) curves behind the main dot to suggest motion. A short vertical stand and horizontal base sit below the monitor outline.",
    liveUrl: "https://da-rk.vercel.app",
    sourceUrl: "https://github.com/rabihzsiddiqui/daRk",
    slidesUrl: null,
  },
  {
    slug: "scribe",
    name: "scRibe",
    nameUpper: "SCRIBE",
    category: "WRITING TOOL",
    shortDescription: "A distraction-free writing workspace with word count, reading time, and a built-in timer.",
    description:
      "A distraction-free writing workspace with write, preview, and read modes. Tracks word count, character count, reading time, and session progress in real time. Includes a built-in Pomodoro timer for focused writing sessions and a dark/light theme that persists across visits.",
    year: "2025",
    tags: ["Next.js", "TypeScript", "Tailwind CSS"],
    color: "#ff6b35",
    iconDescription:
      "Stylized document icon with three horizontal lines representing text, and a pencil or cursor at the top-right corner",
    liveUrl: "https://sc-ribe.vercel.app/",
    sourceUrl: "https://github.com/rabihzsiddiqui/scRibe",
    slidesUrl: null,
  },
  {
    slug: "nura",
    name: "nuRa",
    nameUpper: "NURA",
    category: "SYMPTOM TRACKER",
    shortDescription: "A three-tap symptom tracker that works offline and keeps everything on the device.",
    description:
      "Local-first symptom tracker. Logs a symptom, severity, and a note in three taps, laid out by day and month. Installable, works offline, and stores everything in IndexedDB on the device. No account, no backend. Severity reads through shape and luminance instead of red and green, keeping it usable with color vision deficiency.",
    year: "2026",
    tags: ["TypeScript", "React", "Next.js", "Tailwind CSS", "Dexie.js", "IndexedDB"],
    color: "#fb7185",
    iconDescription:
      "A heart-shaped clock. The outer shape is a classic heart outline (two rounded bumps at the top meeting in a small dip, curving down to a point at the bottom), drawn with stroke='currentColor', strokeWidth='1.5', fill='none', and strokeLinejoin='round'. The heart should be roughly 32px tall, centered within the 48x48 viewBox. Inside the heart, place two clock hands meeting at the visual center of the heart shape (slightly above the geometric center to account for the heart's pointed bottom). The hour hand is shorter (~5px long) pointing roughly to the 10 o'clock position, and the minute hand is longer (~8px long) pointing roughly to the 2 o'clock position. Both hands use stroke='currentColor', strokeWidth='1.5', strokeLinecap='round'. At the meeting point of the hands, place a small filled dot (~1.5px radius) using fill='currentColor' to anchor the clock mechanism. Do not add hour markers, numbers, or a separate inner circle for the clock face. The heart shape itself serves as the clock face. Keep the whole composition simple, gentle, and balanced.",
    liveUrl: "https://nu-ra.vercel.app",
    sourceUrl: "https://github.com/rabihzsiddiqui/nuRa",
    slidesUrl: null,
  },
  {
    slug: "spectra",
    name: "spectRa",
    nameUpper: "SPECTRA",
    category: "ACCESSIBILITY",
    shortDescription: "Shows how color pairings look under different types of color vision deficiency.",
    description:
      "Still a work in progress. A client-side color accessibility tool that goes beyond basic contrast checks by showing how color pairings appear under different types of color vision deficiency and suggesting better alternatives. Built by someone who is colorblind, for people who want to design more accessibly.",
    year: "2025",
    tags: ["Next.js", "TypeScript", "Tailwind CSS"],
    color: "#fbbf24",
    iconDescription:
      "An eye icon with a spectrum or rainbow arc across it, representing color vision. Keep it simple: circle for the eye, arc above.",
    liveUrl: "https://spectra-oculi.vercel.app/",
    sourceUrl: "https://github.com/rabihzsiddiqui/spectRa",
    slidesUrl: null,
  },
  {
    slug: "nyra",
    name: "Nyra",
    nameUpper: "NYRA",
    category: "AI COMPANION DEVICE",
    shortDescription: "An AI fairy companion device with a Pepper's Ghost hologram, in development.",
    description:
      "AI fairy companion device, in development. The fairy is built in Three.js and GLSL with four animation states, reflected above the device as a Pepper's Ghost hologram. A WebSocket server in the firmware broadcasts state to the visual, with socket work kept off the audio task. The device screen shows dialogue only, which freed 7.6 MB of flash. The live link is the early interface prototype.",
    year: "2026",
    tags: ["Three.js", "GLSL", "WebSockets", "ESP32-S3", "ESP-IDF", "Vite"],
    color: "#818cf8",
    iconDescription:
      "Abstract orb or sphere with radiating lines, representing an AI entity. Concentric circles with small dots at cardinal points.",
    liveUrl: "https://nyra-prototype.vercel.app/",
    sourceUrl: "https://github.com/rabihzsiddiqui/nyra-prototype",
    slidesUrl: null,
  },
  {
    slug: "tactical-rpg",
    name: "Tactical RPG",
    nameUpper: "TACTICAL RPG",
    category: "TURN-BASED STRATEGY",
    shortDescription: "Grid tactics in the Fire Emblem tradition, remade as a dark fantasy night in the style of 1990s animation.",
    description:
      "A turn-based grid tactics game in the Fire Emblem tradition. Two companies of soldiers take turns moving across the Ashfen Pass and fighting. Every attack is previewed before it is committed, terrain changes the odds, sword beats axe beats lance, and a fallen unit stays dead for the rest of the battle. The first version was built out of boxes. The remake keeps its rules, its map, and its twelve fighters, and everything you see is drawn anew as a dark fantasy night in the manner of 1990s animation.",
    year: "2026",
    tags: ["React", "Three.js", "Vite", "Tailwind CSS", "PWA"],
    color: "#b91c1c",
    liveUrl: "https://tactical-rpg-rust.vercel.app/",
    sourceUrl: "https://github.com/rabihzsiddiqui/tactical-RPG",
    slidesUrl: null,
    flagship: {
      art: "/flagship/tactical-rpg.webp",
      loop: "/flagship/tactical-rpg-loop.mp4",
      videos: [
        { src: "/flagship/tactical-rpg-battle.mp4", poster: "/flagship/tactical-rpg-battle.webp", label: "one battle, original and remake" },
        { src: "/flagship/tactical-rpg-cast.mp4", poster: "/flagship/tactical-rpg.webp", label: "all twelve fighters, original and remake" },
      ],
    },
  },
  {
    slug: "kira",
    name: "kiRa",
    nameUpper: "KIRA",
    category: "ACTION COMBAT",
    shortDescription: "A Zelda-style katana combat engine demo with lock-on, perfect dodges, and slow motion.",
    description:
      "A browser-based combat engine for a third-person action game, built around a katana. The moveset takes after Twilight Princess, with Z-targeting, contextual evades, directional slashes, and a spin attack. On top of that sits a Stellar Blade style layer of perfect dodges, perfect blocks, counters, and slow motion. The gameplay core is plain TypeScript with no engine dependencies, so rendering, physics, and audio plug in through small interfaces. This demo runs it in Three.js against a training dummy. kiRa was the first iteration that led to Fowler Momentum.",
    year: "2026",
    tags: ["React", "Three.js", "Vite", "Tailwind CSS", "PWA"],
    color: "#2dd4bf",
    iconDescription:
      "A minimal katana icon: a gently curved blade running from upper-right to lower-left, a small round guard at the base of the blade, and a short thicker grip past the guard. A faint arc above the blade suggests a slash. Monoline, stroke='currentColor', strokeWidth='1.5', strokeLinecap='round', no fill.",
    liveUrl: "https://ki-ra-two.vercel.app",
    sourceUrl: "https://github.com/rabihzsiddiqui/kiRa",
    slidesUrl: null,
  },
  {
    slug: "restaurant-rating-analysis",
    name: "Restaurant Rating Analysis",
    nameUpper: "RESTAURANT ANALYSIS",
    category: "DATA SCIENCE",
    shortDescription: "Explored whether restaurant ratings relate to geographic proximity using real review data.",
    description:
      "Looked at whether restaurant ratings relate to geographic proximity using a real review dataset. Built in Jupyter with Python, pandas, and data visualization to explore patterns and present the results clearly.",
    year: "2024",
    tags: ["Python", "Jupyter Notebook", "Pandas", "Matplotlib"],
    color: "#34d399",
    iconDescription:
      "Bar chart icon with three bars of different heights and a small map pin above one of them",
    liveUrl: null,
    sourceUrl:
      "https://github.com/rabihzsiddiqui/Restaurant_Rating_Analysis/blob/dataproject/Restaurant_Rating_Analysis_Complete.ipynb",
    slidesUrl: null,
  },
  {
    slug: "visa",
    name: "V.I.S.A",
    nameUpper: "V.I.S.A",
    category: "UX CONCEPT",
    shortDescription: "A concept assistive tool that helps visually impaired users navigate their surroundings.",
    description:
      "A concept for an assistive tool that helps visually impaired users navigate their surroundings with more confidence. The idea combines haptic feedback, spatial audio, and environmental awareness, with accessibility and usability kept at the center of the project.",
    year: "2024",
    tags: [
      "Google Workspace",
      "Mind Maps",
      "UX Design",
      "Accessibility",
    ],
    color: "#f87171",
    iconDescription:
      "Simplified compass or navigation icon with radiating waves, representing spatial awareness and guidance",
    liveUrl: null,
    sourceUrl: null,
    slidesUrl:
      "https://docs.google.com/presentation/d/1_LtnJbvFi7YNItDpYPvUZvkwUi15jeFHNBYP9KKGZSw/edit?usp=sharing",
  },
  {
    slug: "fowler-momentum",
    name: "Fowler Momentum",
    nameUpper: "FOWLER MOMENTUM",
    category: "THIRD-PERSON PARKOUR",
    shortDescription: "Third-person parkour with Kestrel: wall runs, vaults, and a cape that opens into wings.",
    description:
      "Third-person parkour with Kestrel, in the same universe as Peak Fowler. She sprints, vaults, climbs, slides, and runs along walls, and on her second jump her cape opens into wings. She also fights with knives, a sword, bare hands, and three spells, and her strikes change with the way she moves. There are two maps to race through: a grassy mountain top near sunset and a citadel in the moonlight. It plays with mouse and keyboard, a controller, or touch. The game is a work in progress, so expect it to keep changing.",
    year: "2026",
    tags: ["Three.js", "TypeScript", "WebGL", "Vite"],
    color: "#5b7cff",
    liveUrl: "https://fowler-momentum.vercel.app",
    sourceUrl: "https://github.com/rabihzsiddiqui/fowler-momentum",
    slidesUrl: null,
    flagship: { art: "/flagship/fowler-momentum.webp", wip: true },
  },
  {
    slug: "peak-fowler",
    name: "Peak Fowler",
    nameUpper: "PEAK FOWLER",
    category: "FIRST-PERSON ARENA",
    shortDescription: "A first-person arena game where you cast spells by hand and turn into an animal.",
    description:
      "A first-person arena game for the browser, set in a dark fantasy world and inspired by Metroid Prime Hunters. You cast spells with your bare hand, each with its own gesture, and turn into an animal to move in ways a hunter can't. Play as Kestrel, who becomes a bird, or Tusk, who becomes a boar. You fight bots for now, with online play to come later. It plays with mouse and keyboard, a controller, or touch.",
    year: "2026",
    tags: ["Three.js", "TypeScript", "WebGL", "Vite"],
    color: "#8b6cf6",
    liveUrl: "https://peak-fowler.vercel.app",
    sourceUrl: "https://github.com/rabihzsiddiqui/peak-fowler",
    slidesUrl: null,
    flagship: { art: "/flagship/peak-fowler.webp" },
  },
];

// ── Flagships ──────────────────────────────────────────────
// The games that stand above the categories, in the order they are shown.
// public/desk/games.webp holds their art for the desk monitor in the same order.

export const flagships = ["tactical-rpg", "fowler-momentum", "peak-fowler"].map(
  (slug) => projects.find((p) => p.slug === slug)!
);

// ── Slug → browser category mapping ────────────────────────
// Used by the project detail page to back-link to the correct Level 2 grid.
// Flagships are not in here, they go back to Level 1.

export const SLUG_TO_CATEGORY: Record<string, "tools" | "experiments" | "research"> = {
  audora:                     "tools",
  compresso:                  "tools",
  screen:                     "tools",
  dark:                       "tools",
  pomodoro:                   "tools",
  scribe:                     "tools",
  nura:                       "experiments",
  spectra:                    "experiments",
  nyra:                       "experiments",
  kira:                       "experiments",
  "restaurant-rating-analysis": "research",
  visa:                       "research",
};
