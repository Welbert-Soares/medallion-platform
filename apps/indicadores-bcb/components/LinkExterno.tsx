import type { ComponentProps } from "react";

/** Link to another site: opens in a new tab, so the page (and the chat in it) stays open, and says so to screen readers. */
export function LinkExterno({ aviso = "abre em nova aba", children, ...props }: ComponentProps<"a"> & { href: string; aviso?: string }) {
  return (
    <a {...props} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> ({aviso})</span>
    </a>
  );
}
