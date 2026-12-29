// lib/about.ts
// The words on the About page: why the site looks the way it does.

export const siteStory = {
  /** What people say, in two halves for narrow places. The desk's main monitor shows it while ABOUT is highlighted. */
  quote: ["It reminds me", "of Overwatch..."],
  people:
    "People keep saying that. One of them said it in the interview that took me to the final round at a company. Another said it in person, and he is my Team Lead at Meta now.",
  reason:
    "They are not wrong. The angled panels, the slanted fonts, everything sliding in like a futuristic lobby. I spent almost a decade in that menu (until they changed it recently), and I fell in love with its design language, so I rebuilt it as a portfolio.",
  question: "It’s a game?",
  /** The middle part links to the games */
  answer: ["I wish it was, but ", "I do make them", "."],
  point:
    "That is kind of the whole point of this site. When I have true passion for something, I will try my hardest to make it happen.",
} as const;
