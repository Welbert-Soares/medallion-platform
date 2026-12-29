import { FaExternalLinkAlt } from "react-icons/fa";
import { LinkExterno } from "./LinkExterno";

/** Name of a Wikidata item, linked to its page there when it is known. */
export function LinkWikidata({ url, titulo }: { url: string | null; titulo: string }) {
  if (!url) return <span className="font-medium">{titulo}</span>;
  return (
    <LinkExterno href={url} aviso="abre o Wikidata em nova aba" className="font-medium transition-colors hover:text-primary">
      {titulo} <FaExternalLinkAlt aria-hidden="true" className="ml-1 inline h-2.5 w-2.5 align-baseline text-gray-400 dark:text-gray-500" />
    </LinkExterno>
  );
}
