import { Chat } from "@/components/Chat";
import { Painel } from "@/components/Painel";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Indicadores do Banco Central</h1>
        <p className="text-sm text-texto-2">
          Meta Selic, IPCA e dólar PTAX desde 2020 (séries do SGS, Banco Central), atualizados todo dia pela
          plataforma Medallion.
        </p>
      </header>
      <Painel />
      <Chat />
    </main>
  );
}
