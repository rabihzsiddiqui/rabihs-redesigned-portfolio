"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface BackButtonProps {
  href?: string;
  onClick?: () => void;
  escKey?: boolean;
}

export default function BackButton({ href, onClick, escKey }: BackButtonProps) {
  const router = useRouter();

  function handleBack() {
    if (onClick) {
      onClick();
    } else if (href) {
      router.push(href);
    } else {
      router.back();
    }
  }

  useEffect(() => {
    if (!escKey) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (onClick) {
        onClick();
      } else if (href) {
        router.push(href);
      } else {
        router.back();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [escKey, href, onClick, router]);

  return (
    <button type="button" className="plate" onClick={handleBack} aria-label="Go back to previous page">
      <kbd aria-hidden="true" className="hidden sm:inline">ESC</kbd>
      BACK
    </button>
  );
}
