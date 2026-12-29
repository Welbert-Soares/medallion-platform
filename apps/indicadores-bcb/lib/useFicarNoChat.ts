import { useLayoutEffect, useRef } from "react";

/**
 * Keeps a reader who arrived by a link to `#chat` at the chat when `conteudo`, loaded above it, changes and pushes it
 * down. Browsers with scroll anchoring already do it; the others would leave them in the middle of the charts.
 */
export function useFicarNoChat(conteudo: unknown) {
  const topoAnterior = useRef<number | null>(null);

  useLayoutEffect(() => {
    const chat = document.getElementById("chat");
    if (!chat) return;
    const estavaNoChat = topoAnterior.current !== null && Math.abs(window.scrollY - topoAnterior.current) < 100;
    if (window.location.hash === "#chat" && estavaNoChat) chat.scrollIntoView({ behavior: "instant" });
    topoAnterior.current = chat.getBoundingClientRect().top + window.scrollY;
  }, [conteudo]);
}
