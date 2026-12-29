"use client";

import { useRef } from "react";
import { MOTION, gsap, reveal, useGSAP } from "@/lib/gsap";

/** List whose items (`<li>` children, drawn on the server) rise one after the other when it enters the screen. */
export function ListaLinks({ className, children }: { className: string; children: React.ReactNode }) {
  const lista = useRef<HTMLUListElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION, () => {
        reveal("li", lista.current!);
      });
    },
    { scope: lista },
  );

  return <ul ref={lista} className={className}>{children}</ul>;
}
