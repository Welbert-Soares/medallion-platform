/** Section title with one part in green. Each word is on its own so `animarTitulos` (lib/gsap.ts) can raise it. */
export function Titulo({ antes, destaque, depois = "", className = "text-3xl font-bold md:text-4xl" }: {
  antes: string; destaque: string; depois?: string; className?: string;
}) {
  const palavras = [
    ...antes.split(" ").map((texto) => ({ texto, verde: false })),
    ...destaque.split(" ").map((texto) => ({ texto, verde: true })),
    ...depois.split(" ").filter(Boolean).map((texto) => ({ texto, verde: false })),
  ];
  return (
    // The padding leaves room, inside the clip, for the descenders of the largest size.
    <h2 data-titulo className={`-mb-[0.15em] overflow-hidden pb-[0.15em] ${className}`}>
      {palavras.map(({ texto, verde }, i) => (
        <span key={i}>
          {i > 0 && " "}
          <span data-palavra className={`inline-block ${verde ? "text-primary" : ""}`}>{texto}</span>
        </span>
      ))}
    </h2>
  );
}
