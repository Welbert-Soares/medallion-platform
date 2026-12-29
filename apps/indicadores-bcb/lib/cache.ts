// The data changes once a day (the medallion job runs at 06:00 BRT): a short in-memory cache keeps
// the warehouse from running the same queries on every page view.
const TTL_MS = 10 * 60 * 1000;

/** Wraps a loader so calls within 10 minutes share one result. A failure is not kept. */
export function comCache<T>(carregar: () => Promise<T>): () => Promise<T> {
  let cache: { at: number; value: Promise<T> } | null = null;
  return () => {
    if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
    const value = carregar();
    cache = { at: Date.now(), value };
    value.catch(() => { cache = null; });
    return value;
  };
}

/** On the public site (Vercel) the CDN serves one copy to every visitor, so page views don't wake the
 *  warehouse. Databricks Apps has no CDN and ignores it. */
export const CACHE_CDN = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=21600" };
