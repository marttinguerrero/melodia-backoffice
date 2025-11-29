export type SongMetrics = { plays: number; likes: number; shares: number };
export type CollectionMetrics = { totalPlays: number; likes: number; shares: number };

type JsonObject = Record<string, unknown>;

function isObject(v: unknown): v is JsonObject {
  return typeof v === "object" && v !== null;
}

function pickData(raw: unknown): JsonObject {
  // soporta { data: {...} } o directamente {...}
  if (isObject(raw) && "data" in raw && isObject((raw as JsonObject).data)) {
    return (raw as JsonObject).data as JsonObject;
  }
  return isObject(raw) ? raw : {};
}

function num(x: unknown): number {
  const n =
    typeof x === "string" ? Number(x) :
    typeof x === "number" ? x :
    0;
  return Number.isFinite(n) ? n : 0;
}

function normalizeSong(raw: unknown): SongMetrics {
  const d = pickData(raw);
  return {
    plays: num(d.plays ?? d.totalPlays),
    likes: num(d.likes ?? d.totalLikes),
    shares: num(d.shares ?? d.totalShares),
  };
}

function normalizeCollection(raw: unknown): CollectionMetrics {
  const d = pickData(raw);
  return {
    totalPlays: num(d.totalPlays ?? d.plays),
    likes: num(d.likes ?? d.totalLikes),
    shares: num(d.shares ?? d.totalShares),
  };
}

export async function fetchSongMetrics(songId: string): Promise<SongMetrics> {
  const r = await fetch(`/api/metrics/songs/${encodeURIComponent(songId)}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const json: unknown = await r.json();
  return normalizeSong(json);
}

export async function fetchCollectionMetrics(collectionId: string): Promise<CollectionMetrics> {
  const r = await fetch(`/api/metrics/collections/${encodeURIComponent(collectionId)}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const json: unknown = await r.json();
  return normalizeCollection(json);
}

export function toCSV(rows: Array<Record<string, string | number | boolean | null | undefined>>): string {
  const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = cols.map(esc).join(",");
  const body = rows.map((r) => cols.map((c) => esc(r[c])).join(",")).join("\n");
  return `${header}\n${body}\n`;
}
