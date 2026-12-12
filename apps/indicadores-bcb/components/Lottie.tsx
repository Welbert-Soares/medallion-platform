"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/gsap";

/**
 * Plays a Lottie animation (.json in public/animations). The light player (lottie-web) is only
 * downloaded by the browser when one is on the page, and the animation only runs while on screen.
 * With `rolagem`, its frames follow the scroll instead of playing on a loop.
 * Under "reduce motion", it shows a still frame. Credits and license: public/animations/LICENSE.md.
 */
export function Lottie({
  src,
  rotulo,
  rolagem = false,
  className = "",
}: {
  src: string;
  /** Description for screen readers. Without it the animation is decorative. */
  rotulo?: string;
  /** Ties the frames to the scroll while the element crosses the screen. */
  rolagem?: boolean;
  className?: string;
}) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = container.current;
    // Hidden by CSS (e.g. `hidden md:block` on phones): download nothing.
    if (!el || el.getClientRects().length === 0) return;
    let cancelado = false;
    let limpar = () => {};

    import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      if (cancelado) return;
      const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const animacao = lottie.loadAnimation({
        container: el,
        renderer: "svg",
        path: src,
        loop: !rolagem,
        autoplay: false,
        rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
      });

      if (reduzir) {
        animacao.addEventListener("DOMLoaded", () => animacao.goToAndStop(animacao.totalFrames * 0.6, true));
        limpar = () => animacao.destroy();
        return;
      }

      if (rolagem) {
        let gatilho: ScrollTrigger | undefined;
        animacao.addEventListener("DOMLoaded", () => {
          gatilho = ScrollTrigger.create({
            trigger: el,
            start: "top 90%",
            end: "bottom 30%",
            scrub: 0.6,
            onUpdate: (s) => animacao.goToAndStop(s.progress * (animacao.totalFrames - 1), true),
          });
        });
        limpar = () => {
          gatilho?.kill();
          animacao.destroy();
        };
        return;
      }

      const observador = new IntersectionObserver(([entrada]) =>
        entrada.isIntersecting ? animacao.play() : animacao.pause(),
      );
      observador.observe(el);
      limpar = () => {
        observador.disconnect();
        animacao.destroy();
      };
    });

    return () => {
      cancelado = true;
      limpar();
    };
  }, [src, rolagem]);

  return (
    <div
      ref={container}
      className={className}
      {...(rotulo ? { role: "img", "aria-label": rotulo } : { "aria-hidden": true })}
    />
  );
}
