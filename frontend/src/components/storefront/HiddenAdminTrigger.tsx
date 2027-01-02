"use client";

import React, { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export default function HiddenAdminTrigger({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const tapCountRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName;
      if (
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.altKey && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        router.push("/studio-portal");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [router]);

  const handleTap = () => {
    tapCountRef.current += 1;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      timerRef.current = null;
      router.push("/studio-portal");
      return;
    }

    timerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
      timerRef.current = null;
    }, 3000);
  };

  return (
    <span onClick={handleTap} className="select-none">
      {children}
    </span>
  );
}
