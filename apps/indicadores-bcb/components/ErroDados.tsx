/** Shown in place of a page's data when it cannot be loaded. */
export function ErroDados({ titulo, mensagem, onTentar }: { titulo: string; mensagem: string; onTentar: () => void }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm dark:border-red-900 dark:bg-red-950/40" role="alert">
      <p className="font-semibold">{titulo}</p>
      <p className="mt-1 text-gray-600 dark:text-gray-300">{mensagem}</p>
      <button onClick={onTentar} className="mt-4 rounded-md bg-primary-strong px-4 py-2 font-medium text-white transition-colors hover:bg-primary-stronger">
        Tentar de novo
      </button>
    </div>
  );
}
