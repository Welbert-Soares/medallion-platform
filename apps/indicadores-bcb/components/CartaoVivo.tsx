"use client";

import { m } from "framer-motion";
import { cardHover } from "@/lib/animacoes";

/** List item that lifts under the pointer. It is the only client part of a card drawn on the server. */
export function CartaoVivo({ className, children }: { className: string; children: React.ReactNode }) {
  return <m.li {...cardHover} className={className}>{children}</m.li>;
}
