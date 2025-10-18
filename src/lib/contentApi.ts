// src/lib/contentApi.ts
/**
 * Capa de acceso a la Content API.
 * - En el navegador, usa el proxy /api/content (evita CORS/red interna y añade cookies).
 * - En Node (SSR), llama directo a la base definida por envs (no requiere cookie).
 */

const isBrowser = typeof window !== "undefined";

const NODE_BASE =
  process.env.CONTENT_API_BASE ??
  process.env.NEXT_PUBLIC_CONTENT_API_BASE ??
  "http://content-api:8080";

const BASE = isBrowser ? "/api/content" : NODE_BASE;

// ----------------------------- Tipos -----------------------------

export type EffectiveStatus =
  | "Publicado"
  | "Programado"
  | "No-disponible-región"
  | "Bloqueado-admin";

export type Song = {
  id: string;
  title: string;
  mainArtist?: string;
  collectionTitle?: string;
  publishedAt?: string | null;
  duration?: number; // ms
  explicit?: boolean;
};

export type PlaylistSongRef = { songId?: string; id?: string; _id?: string } | string;

export type Playlist = {
  id: string;
  title: string; // name/title
  description?: string;
  isPublished?: boolean;
  publishedAt?: string | null;
  songs?: PlaylistSongRef[]; // ids u objetos
  ownerId?: string;
  ownerName?: string;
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

function extractId(u: unknown): string | null {
  if (typeof u === "string") return u;
  if (!isObj(u)) return null;
  return readStr(u, "songId") ?? readStr(u, "_id") ?? readStr(u, "id") ?? null;
}

function unwrapData(u: unknown): unknown {
  // Acepta {data:[...]} o directamente [...]
  if (isObj(u) && Array.isArray((u as J).data)) {
    return (u as J).data as unknown[];
  }
  return u;
}

// -------------------------- Mapeadores ---------------------------

const mapSong = (u: unknown): Song | null => {
  if (!isObj(u)) return null;
  const id = readStr(u, "_id") ?? readStr(u, "id");
  const title = readStr(u, "title");
  if (!id || !title) return null;
  return {
    id,
    title,
    mainArtist: readStr(u, "artist") ?? readStr(u, "mainArtist"),
    collectionTitle: readStr(u, "collectionTitle"),
    publishedAt: readStr(u, "published_at") ?? readStr(u, "publishedAt") ?? null,
    duration: readNum(u, "duration") ?? readNum(u, "duration_ms"),
    explicit: readBool(u, "explicit"),
  };
};

const mapPlaylist = (u: unknown): Playlist | null => {
  if (!isObj(u)) return null;
  const id = readStr(u, "_id") ?? readStr(u, "id");
  const title = readStr(u, "name") ?? readStr(u, "title");
  if (!id || !title) return null;

  let songs: PlaylistSongRef[] | undefined;
  if (Array.isArray((u as J).songs)) {
    const raw = (u as J).songs as unknown[];
    songs = raw.map((r) => {
      const sid = extractId(r);
      return sid ?? (r as PlaylistSongRef);
    });
  }

  return {
    id,
    title,
    description: readStr(u, "description"),
    isPublished: readBool(u, "is_published") ?? readBool(u, "isPublished"),
    publishedAt: readStr(u, "published_at") ?? readStr(u, "publishedAt") ?? null,
    songs,
    ownerId: readStr(u, "ownerId"),
    ownerName: readStr(u, "ownerName"),
  };
};

// ------------------------- Cálculo estado ------------------------

export function effectiveStatus(
  item: { publishedAt?: string | null; isPublished?: boolean; adminBlocked?: boolean; regionBlocked?: boolean },
  now: Date,
  _region: string
): EffectiveStatus {
  // Prioridad: Bloqueado-admin > No-disponible-región > Programado > Publicado
  if (item.adminBlocked) return "Bloqueado-admin";
  if (item.regionBlocked) return "No-disponible-región";
  const ts = item.publishedAt ? Date.parse(item.publishedAt) : NaN;
  if (!Number.isNaN(ts) && ts > now.getTime()) return "Programado";
  return item.isPublished ? "Publicado" : "Programado";
}

// ----------------------------- Fetch -----------------------------

async function getJson(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${BASE}${path}`, {
    cache: "no-store",
    // 👇 en browser enviamos cookie al proxy /api/content
    ...(isBrowser ? { credentials: "include" as const } : {}),
    ...init,
    headers: {
      accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as unknown;
}

export async function fetchSongs(): Promise<Song[]> {
  const data = unwrapData(await getJson(`/songs/`));
  const list = Array.isArray(data) ? (data as unknown[]) : [];
  return list.map(mapSong).filter((s): s is Song => s !== null);
}

export async function fetchSong(id: string): Promise<Song> {
  const data = await getJson(`/songs/${encodeURIComponent(id)}`);
  const val = isObj(data) && isObj((data as J).data) ? mapSong((data as J).data) : mapSong(data);
  if (!val) throw new Error("Song not found");
  return val;
}

export async function fetchPlaylists(): Promise<Playlist[]> {
  const data = unwrapData(await getJson(`/playlists/`));
  const list = Array.isArray(data) ? (data as unknown[]) : [];
  return list.map(mapPlaylist).filter((p): p is Playlist => p !== null);
}

export async function fetchPlaylist(id: string): Promise<Playlist> {
  const data = await getJson(`/playlists/${encodeURIComponent(id)}`);
  const val =
    isObj(data) && isObj((data as J).data) ? mapPlaylist((data as J).data) : mapPlaylist(data);
  if (!val) throw new Error("Playlist not found");
  return val;
}

export async function fetchSongMany(ids: string[]): Promise<Song[]> {
  // Helper para detalle de playlist (traer canciones por ID en paralelo)
  const tasks = ids.map((id) =>
    fetch(`${BASE}/songs/${encodeURIComponent(id)}`, {
      cache: "no-store",
      ...(isBrowser ? { credentials: "include" as const } : {}),
      headers: { accept: "application/json" },
    })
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
