"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Mounts its children only once they come near the screen, so a chart's own draw-in animation
 * plays when the reader scrolls to it instead of at page load. Keeps the height meanwhile.
 */
export function AoVer({ altura, children }: { altura: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisivel(true);
          obs.disconnect();
        }
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ minHeight: altura }}>
      {visivel && children}
    </div>
  );
}
