const ttl = 30_000;
const maxEntries = 20;
const lists = new Map<string, { data: unknown; expiresAt: number }>();
let revision = 0;

export function adminListCacheRevision() {
  return revision;
}

export function clearAdminListCache() {
  revision++;
  lists.clear();
}

export function isCacheableAdminList(path: string) {
  return /^(?:posts|categories|resolutions|banners)(?:\?page=[1-9]\d*)?$/.test(path);
}

export function readAdminList<T>(path: string): T | undefined {
  const entry = lists.get(path);
  if (!entry) return undefined;
  lists.delete(path);
  if (entry.expiresAt <= performance.now()) return undefined;
  lists.set(path, entry);
  return entry.data as T;
}

export function storeAdminList(path: string, data: unknown, requestedRevision: number) {
  if (requestedRevision !== revision) return;

  lists.delete(path);
  lists.set(path, { data, expiresAt: performance.now() + ttl });
  const oldest = lists.keys().next();
  if (lists.size > maxEntries && !oldest.done) lists.delete(oldest.value);
}
