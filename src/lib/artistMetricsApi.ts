import { toCSV } from "@/lib/contentMetricsApi";

type JsonObject = Record<string, unknown>;
const isObject = (v: unknown): v is JsonObject => typeof v === "object" && v !== null;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string => (typeof v === "string" ? v : String(v ?? ""));
function num(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : 0;
  return Number.isFinite(n) ? n : 0;
}
function pickData(raw: unknown): JsonObject {
  if (isObject(raw) && "data" in raw && isObject((raw as JsonObject).data)) {
    return (raw as JsonObject).data as JsonObject;
  }
  return isObject(raw) ? raw : {};
}

export type MetricTrend = { value: number; delta: number; percentChange: number };

export type ArtistOverview = {
  artistId: string;
  period: "daily" | "weekly" | "monthly" | "custom";
  country?: string | null;
  monthlyListeners: MetricTrend;
  plays: MetricTrend;
  saves: MetricTrend;   // en tu backend: likes en período (song likes)
  shares: MetricTrend;

  // CA pide followers: si no lo tenés todavía en backend, queda opcional
  followers?: MetricTrend;
};

export type ArtistTopSong = {
  songId: string;
  title: string;
  artist: string;
  coverUrl?: string;
  plays: number;
  likes: number; // lo mostramos como "Guardados" si querés
};

export type ArtistTopMarket = { country: string; plays: number; listeners: number };

export type ArtistTopPlaylist = {
  playlistId: string;
  name: string;
  description?: string;
  coverUrl?: string;
  userId?: string;
  songCount: number;
  isPublished: boolean;
};

export type ArtistFilters = {
  period: "daily" | "weekly" | "monthly" | "custom";
  start_date?: string; // ISO
  end_date?: string;   // ISO
  country?: string;    // ISO2
};

function normTrend(v: unknown): MetricTrend {
  const o = isObject(v) ? v : {};
  return {
    value: num(o.value),
    delta: num(o.delta),
    percentChange: num(o.percentChange),
  };
}

export async function fetchArtistOverview(artistId: string, f: ArtistFilters): Promise<ArtistOverview> {
  const url = new URL(`/api/metrics/artists/${encodeURIComponent(artistId)}`, window.location.origin);
  url.searchParams.set("period", f.period);
  if (f.start_date) url.searchParams.set("start_date", f.start_date);
  if (f.end_date) url.searchParams.set("end_date", f.end_date);
  if (f.country) url.searchParams.set("country", f.country);

  const r = await fetch(url.toString().replace(window.location.origin, ""), { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);

  const d = pickData(await r.json());
  return {
    artistId: str(d.artistId),
    period: (str(d.period) as ArtistOverview["period"]) || f.period,
    country: (d.country as string | null | undefined) ?? f.country ?? null,
    monthlyListeners: normTrend(d.monthlyListeners),
    plays: normTrend(d.plays),
    saves: normTrend(d.saves),
    shares: normTrend(d.shares),
    followers: d.followers ? normTrend(d.followers) : undefined,
  };
}

export async function fetchArtistTopSongs(
  artistId: string,
  p: { limit?: number; sort_by?: "plays" | "likes" } & Pick<ArtistFilters, "start_date" | "end_date" | "country">
): Promise<ArtistTopSong[]> {
  const url = new URL(`/api/metrics/artists/${encodeURIComponent(artistId)}/top-songs`, window.location.origin);
  if (p.limit) url.searchParams.set("limit", String(p.limit));
  if (p.sort_by) url.searchParams.set("sort_by", p.sort_by);
  if (p.start_date) url.searchParams.set("start_date", p.start_date);
  if (p.end_date) url.searchParams.set("end_date", p.end_date);
  if (p.country) url.searchParams.set("country", p.country);

  const r = await fetch(url.toString().replace(window.location.origin, ""), { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);

  const d = pickData(await r.json());
  return arr(d).map((x) => {
    const o = isObject(x) ? x : {};
    return {
      songId: str(o.songId),
      title: str(o.title),
      artist: str(o.artist),
      coverUrl: typeof o.coverUrl === "string" ? o.coverUrl : undefined,
      plays: num(o.plays),
      likes: num(o.likes),
    };
  });
}

export async function fetchArtistTopMarkets(
  artistId: string,
  p: { limit?: number } & Pick<ArtistFilters, "start_date" | "end_date">
): Promise<ArtistTopMarket[]> {
  const url = new URL(`/api/metrics/artists/${encodeURIComponent(artistId)}/top-markets`, window.location.origin);
  if (p.limit) url.searchParams.set("limit", String(p.limit));
  if (p.start_date) url.searchParams.set("start_date", p.start_date);
  if (p.end_date) url.searchParams.set("end_date", p.end_date);

  const r = await fetch(url.toString().replace(window.location.origin, ""), { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);

  const d = pickData(await r.json());
  return arr(d).map((x) => {
    const o = isObject(x) ? x : {};
    return { country: str(o.country), plays: num(o.plays), listeners: num(o.listeners) };
  });
}

export async function fetchArtistTopPlaylists(artistId: string, p: { limit?: number }): Promise<ArtistTopPlaylist[]> {
  const url = new URL(`/api/metrics/artists/${encodeURIComponent(artistId)}/top-playlists`, window.location.origin);
  if (p.limit) url.searchParams.set("limit", String(p.limit));

  const r = await fetch(url.toString().replace(window.location.origin, ""), { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);

  const d = pickData(await r.json());
  return arr(d).map((x) => {
    const o = isObject(x) ? x : {};
    return {
      playlistId: str(o.playlistId),
      name: str(o.name),
      description: typeof o.description === "string" ? o.description : undefined,
      coverUrl: typeof o.coverUrl === "string" ? o.coverUrl : undefined,
      userId: typeof o.userId === "string" ? o.userId : undefined,
      songCount: num(o.songCount),
      isPublished: Boolean(o.isPublished),
    };
  });
}

export function exportCSV(filename: string, rows: Array<Record<string, string | number | boolean | null | undefined>>) {
  const csv = toCSV(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
