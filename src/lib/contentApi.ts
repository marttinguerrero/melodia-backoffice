/**
 * Capa de acceso a la Content API.
 * Siempre usamos el proxy /api/content para que se inyecte el JWT desde la cookie bo_token.
 */

const BASE = "/api/content";

// ----------------------------- Tipos -----------------------------

export type EffectiveStatus =
  | "Publicado"
  | "Programado"
  | "No-disponible-región"
  | "Bloqueado-admin";

export type Song = {
  id: string;
  title: string;
  mainArtist?: string;          // <- sin null en el tipo
  duration?: number;            // ms si aplica
  collectionTitle?: string;
  publishedAt?: string | null;
};

export type PlaylistSongRef =
  | string
  | { songId?: string; _id?: string; id?: string };

export type Playlist = {
  id: string;
  title: string;
  description?: string;
  ownerId?: string;
  ownerName?: string;
  isPublished: boolean;
  publishedAt?: string | null;
  songs: PlaylistSongRef[];
};

export type CollectionSong = {
  id: string;
  title: string;
  artist?: string;
  duration?: number;
  order: number;
  earlyReleaseDate?: string | null;
};

export type Collection = {
  id: string;
  name: string;
  artistId?: string;
  artistName?: string;
  type?: string;
  genre?: string;
  coverUrl?: string;
  createdAt?: string;
  releaseDate?: string | null;
  credits?: unknown[];
  songs: CollectionSong[];
};

// --------------------------- Utilidades --------------------------

type J = Record<string, unknown>;
const isObj = (u: unknown): u is J => typeof u === "object" && u !== null;

const readStr = (o: J, k: string) =>
  typeof o[k] === "string" ? (o[k] as string) : undefined;
const readNum = (o: J, k: string) =>
  typeof o[k] === "number" ? (o[k] as number) : undefined;
const readBool = (o: J, k: string) =>
  typeof o[k] === "boolean" ? (o[k] as boolean) : undefined;

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
}
function str(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}
function bool(v: unknown): boolean {
  return v === true;
}
function num(v: unknown): number | undefined {
  return typeof v === "number" ? v : undefined;
}

function extractId(u: unknown): string | null {
  if (typeof u === "string") return u;
  if (!isObj(u)) return null;
  return readStr(u, "songId") ?? readStr(u, "_id") ?? readStr(u, "id") ?? null;
}

// --- HTTP base (con proxy /api/content) ---
async function apiGET<T>(path: string): Promise<T> {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const r = await fetch(`${base}/api/content/${path}`, { cache: "no-store" });
  if (!r.ok) {
    const txt = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status}${txt ? `: ${txt}` : ""}`);
  }
  return r.json() as Promise<T>;
}

async function getJson(path: string, init?: RequestInit): Promise<unknown> {
  const r = await fetch(`${BASE}${path}`, { cache: "no-store", ...init });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()) as unknown;
}

function unwrapData(u: unknown): unknown {
  if (isObj(u) && Array.isArray((u as J).data)) {
    return (u as J).data as unknown[];
  }
  return u;
}

// -------------------------- Normalizadores -----------------------

const mapSong = (u: unknown): Song | null => {
  if (!isObj(u)) return null;
  const id = readStr(u, "_id") ?? readStr(u, "id");
  const title = readStr(u, "title");
  if (!id || !title) return null;
  return {
    id,
    title,
    mainArtist: readStr(u, "mainArtist") ?? readStr(u, "artist") ?? undefined,
    collectionTitle: readStr(u, "collectionTitle") ?? undefined,
    publishedAt: readStr(u, "publishedAt") ?? readStr(u, "published_at") ?? null,
    duration: readNum(u, "duration") ?? readNum(u, "duration_ms") ?? undefined,
  };
};

function normalizePlaylist(input: unknown): Playlist {
  const o = asObj(input);
  const id = str(o["id"]) ?? str(o["_id"]) ?? "";
  return {
    id,
    title: str(o["title"]) ?? str(o["name"]) ?? "(sin título)",
    description: str(o["description"]),
    ownerId: str(o["ownerId"]) ?? str(o["userId"]),
    ownerName: str(o["ownerName"]),
    isPublished: bool(o["isPublished"]) || bool(o["is_published"]),
    publishedAt: str(o["publishedAt"]) ?? str(o["published_at"]) ?? null,
    songs: (Array.isArray(o["songs"]) ? (o["songs"] as unknown[]) : []) as PlaylistSongRef[],
  };
}

function normalizeCollectionSong(input: unknown, idx: number): CollectionSong {
  const o = asObj(input);
  const id = str(o["id"]) ?? str(o["_id"]) ?? str(o["songId"]) ?? "";
  return {
    id,
    title: str(o["title"]) ?? "(sin título)",
    artist: str(o["artist"]),
    duration: num(o["duration"]),
    order: typeof o["order"] === "number" ? (o["order"] as number) : idx,
    earlyReleaseDate: str(o["earlyReleaseDate"]) ?? str(o["early_release_date"]) ?? null,
  };
}

function normalizeCollection(input: unknown): Collection {
  const o = asObj(input);
  const id = str(o["id"]) ?? str(o["_id"]) ?? "";
  const songsArr = Array.isArray(o["songs"]) ? (o["songs"] as unknown[]) : [];
  return {
    id,
    name: str(o["name"]) ?? "(sin nombre)",
    artistId: str(o["artistId"]),
    artistName: str(o["artistName"]),
    type: str(o["type"]),
    genre: str(o["genre"]),
    coverUrl: str(o["coverUrl"]),
    createdAt: str(o["createdAt"]),
    releaseDate: str(o["releaseDate"]) ?? null,
    credits: Array.isArray(o["credits"]) ? o["credits"] : [],
    songs: songsArr.map((s, i) => normalizeCollectionSong(s, i)),
  };
}

// ----------------------------- Fetch -----------------------------

export async function fetchSongs(): Promise<Song[]> {
  const data = unwrapData(await getJson(`/songs/`));
  const list = Array.isArray(data) ? (data as unknown[]) : [];
  return list.map(mapSong).filter((s): s is Song => s !== null);
}

export async function fetchSong(id: string): Promise<Song> {
  const data = await getJson(`/songs/${id}`);
  const val =
    isObj(data) && isObj((data as J).data) ? mapSong((data as J).data) : mapSong(data);
  if (!val) throw new Error("Song not found");
  return val;
}

export async function fetchSongMany(ids: string[]): Promise<Song[]> {
  if (!ids.length) return [];
  // Versión paralela por ID (si no tenés endpoint batch)
  const tasks = ids.map((id) =>
    fetch(`${BASE}/songs/${id}`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) return null;
        const j = (await r.json()) as unknown;
        const u = isObj(j) && isObj((j as J).data) ? (j as J).data : j;
        return mapSong(u);
      })
      .catch(() => null)
  );
  const arr = await Promise.all(tasks);
  return arr.filter((s): s is Song => s !== null);
}

export async function fetchPlaylists(): Promise<Playlist[]> {
  const { data } = await apiGET<{ data: unknown[] }>("playlists");
  return (Array.isArray(data) ? data : []).map(normalizePlaylist);
}

export async function fetchPlaylist(id: string): Promise<Playlist> {
  const { data } = await apiGET<{ data: unknown }>(`playlists/${id}`);
  return normalizePlaylist(data);
}

export async function fetchCollections(): Promise<Collection[]> {
  const { data } = await apiGET<{ data: unknown[] }>("collections");
  return (Array.isArray(data) ? data : []).map(normalizeCollection);
}

export async function fetchCollection(id: string): Promise<Collection> {
  const { data } = await apiGET<{ data: unknown }>(`collections/${id}`);
  return normalizeCollection(data);
}

// ------------------------- Cálculo estado ------------------------

export function effectiveStatus(
  item: {
    publishedAt?: string | null;
    isPublished?: boolean;
    adminBlocked?: boolean;
    regionBlocked?: boolean;
  },
  now: Date,
  _region: string
): EffectiveStatus {
  if (item.adminBlocked) return "Bloqueado-admin";
  if (item.regionBlocked) return "No-disponible-región";
  const ts = item.publishedAt ? Date.parse(item.publishedAt) : NaN;
  if (!Number.isNaN(ts) && ts > now.getTime()) return "Programado";
  return item.isPublished ? "Publicado" : "Programado";
}
