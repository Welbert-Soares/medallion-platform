"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * A step of the tour, dimmed until the reader scrolls to it: `data-apagado` drives the styles of the whole `group`.
 * Steps side by side light up from left to right. The dimmed look is `motion-safe:` only, so under "reduce
 * motion", and without JavaScript, every step is lit from the start.
 */
export function PassoTour({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const coluna = [...el.parentElement!.children].filter((li) => (li as HTMLElement).offsetTop === el.offsetTop).indexOf(el);
    const obs = new IntersectionObserver(
      ([e]) => {
        el.toggleAttribute("data-apagado", !e.isIntersecting);
        if (e.isIntersecting) obs.disconnect();
      },
      // The huge top margin also lights the steps a jump down the page skipped over.
      { rootMargin: `100000px 0px -${20 + coluna * 12}% 0px` },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return <li ref={ref} className={`group ${className}`}>{children}</li>;
}
