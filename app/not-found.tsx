// app/not-found.tsx
// 404 page — matches site design: dark background, Rajdhani display text,
// large "404" number, short message, link back to home.
// Server component — no client hooks needed.

import Link from "next/link";

export default function NotFound() {
  return (
    <div
      className="flex h-full flex-col items-center justify-center"
      style={{ paddingBottom: 40 }}
    >
      {/* Large 404 */}
      <div
        style={{
          fontFamily: "var(--font-rajdhani)",
          fontWeight: 700,
          fontSize: "clamp(80px, 18vw, 180px)",
          fontStyle: "italic",
          letterSpacing: "0.02em",
          lineHeight: 1,
          color: "rgba(255,255,255,0.14)",
          userSelect: "none",
          marginBottom: 0,
        }}
        aria-hidden="true"
      >
        404
      </div>

      {/* Message */}
      <h1
        style={{
          fontFamily: "var(--font-rajdhani)",
          fontWeight: 700,
          fontSize: 28,
          color: "var(--text-primary)",
          letterSpacing: "0.04em",
          margin: "0 0 10px",
          textAlign: "center",
        }}
      >
        PAGE NOT FOUND
      </h1>

      <p
        style={{
          fontFamily: "var(--font-dm-sans)",
          fontSize: 16,
          color: "var(--text-dim)",
          lineHeight: 1.6,
          margin: "0 0 32px",
          textAlign: "center",
          maxWidth: 320,
        }}
      >
        nothing here. the page you are looking for does not exist or was moved.
      </p>

      {/* Back to home */}
      <Link href="/" className="plate is-primary">
        BACK TO HOME
      </Link>
    </div>
  );
}
