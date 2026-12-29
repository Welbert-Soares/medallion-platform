import Link from "next/link";
import type { Agente } from "@/lib/cadastro";

/** An agent on the home. The link covers the whole card; with a single agent, the card takes the full width. */
export function CartaoAgente({ agente, largo }: { agente: Agente; largo: boolean }) {
  const { slug, nome, cartao } = agente;
  return (
    // GSAP moves the <li> (components/ListaAgentes.tsx) and CSS lifts the card inside it: never both on the same element.
    <li>
      <div
        className={`relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_18px_44px_-26px_#0006] transition duration-250 hover:shadow-[0_26px_54px_-22px_#0008] motion-safe:hover:-translate-y-1 dark:border-gray-800 dark:bg-gray-900 ${
          largo ? "md:flex-row" : ""
        }`}
      >
        <div
          aria-hidden="true"
          className={`grid h-[clamp(170px,22vw,260px)] place-items-center bg-gradient-to-br from-primary/5 to-primary/15 *:h-[62%] *:max-w-[86%] ${largo ? "md:h-auto md:min-h-65 md:w-2/5" : ""}`}
        >
          {ILUSTRACOES[slug]}
        </div>
        <div className="flex flex-1 flex-col p-6">
          <h3 className="text-2xl font-bold tracking-tight">{nome}</h3>
          <p className="mt-2 text-gray-600 dark:text-gray-300">{cartao.texto}</p>
          <p className="mt-5 text-xs text-gray-500 dark:text-gray-400">Experimente perguntar</p>
          <p className="mb-6 mt-2 self-start rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-2 text-sm dark:bg-gray-800">{cartao.pergunta}</p>
          <Link
            href={`/${slug}`}
            className="mt-auto self-start font-medium text-primary-strong after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary dark:text-primary"
          >
            {cartao.link} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </li>
  );
}

const PONTOS = [[22, 46], [50, 28], [78, 18], [106, 6]];

/** Drawing of each agent, by address. An agent without one gets a plain colored band. */
const ILUSTRACOES: Record<string, React.ReactNode> = {
  // Bars with a rising line.
  indicadores: (
    <svg viewBox="0 0 160 100" className="text-primary">
      {[34, 50, 62, 70, 54].map((h, i) => (
        <rect key={i} x={14 + i * 28} y={96 - h} width="16" height={h} rx="3" fill="currentColor" />
      ))}
      <g className="text-gold">
        <path d="M22 46 50 28 78 18 106 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {PONTOS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill="currentColor" />)}
      </g>
    </svg>
  ),
  // The tape and reading head of a Turing machine.
  "alan-turing": (
    <svg viewBox="0 0 240 100" className="text-primary">
      {["0", "1", "1", "0", "1", "0"].map((n, i) => (
        <g key={i}>
          <rect x={6 + i * 38} y="46" width="38" height="40" fill={i === 3 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="3" />
          <text x={25 + i * 38} y="73" textAnchor="middle" fontSize="20" fontWeight="700" fill={i === 3 ? "#fff" : "currentColor"}>
            {n}
          </text>
        </g>
      ))}
      <g className="text-gold" fill="currentColor">
        <path d="M139 40 127 22h24z" />
        <rect x="123" y="6" width="32" height="16" rx="4" />
      </g>
    </svg>
  ),
};
