/**
 * Capa de acceso a la Content API.
 * Siempre usamos el proxy /api/content para que se inyecte el JWT desde la cookie bo_token.
 */

const BASE = "/api/content";

/* ----------------------------- Tipos ----------------------------- */

export type EffectiveStatus =
  | "Publicado"
  | "Programado"
  | "No-disponible-región"
  | "Bloqueado-admin";

export type Song = {
  id: string;
  title: string;
  mainArtist?: string;          // sin null en el tipo
  duration?: number;            // milisegundos si aplica
  collectionTitle?: string;
  publishedAt?: string | null;
};

export type SongDetail = Song & {
  // espacio para flags (explicit, video) cuando existan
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

export type CollectionWithSongs = {
  id: string;
  name: string;
  artistName: string;
  type: "album" | "single" | "ep" | "playlist" | string;
  coverUrl?: string | null;
  releaseDate?: string | null;
  songs: { id: string; title: string; duration?: number | string; order: number }[];
};

/* --------------------------- Utilidades -------------------------- */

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

/** Normaliza duración a ms desde "m:ss", segundos, ms o string numérica */
function parseDurationToMs(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) {
    return v > 1000 ? Math.round(v) : Math.round(v * 1000);
  }
  if (typeof v === "string") {
    const t = v.trim();
    const mmss = /^(\d{1,2}):([0-5]\d)$/;
    const m = t.match(mmss);
    if (m) {
      const minutes = Number(m[1]);
      const seconds = Number(m[2]);
      return (minutes * 60 + seconds) * 1000;
    }
    const n = Number(t);
    if (Number.isFinite(n)) {
      return n > 1000 ? Math.round(n) : Math.round(n * 1000);
    }
  }
  return undefined;
}

/* --- HTTP base (con proxy /api/content) --- */

async function apiGET<T>(path: string): Promise<T> {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const r = await fetch(`${basePath}/api/content/${path}`, { cache: "no-store" });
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

/* -------------------------- Normalizadores ----------------------- */

const mapSong = (u: unknown): Song | null => {
  if (!isObj(u)) return null;
  const id = readStr(u, "_id") ?? readStr(u, "id");
  const title = readStr(u, "title");
  if (!id || !title) return null;

  const durMs =
    parseDurationToMs((u as J)["duration"]) ??
    parseDurationToMs((u as J)["duration_ms"]) ??
    parseDurationToMs((u as J)["length"]) ??
    parseDurationToMs((u as J)["length_ms"]);

  return {
    id,
    title,
    mainArtist: readStr(u, "mainArtist") ?? readStr(u, "artist") ?? undefined,
    collectionTitle: readStr(u, "collectionTitle") ?? undefined,
    publishedAt: readStr(u, "publishedAt") ?? readStr(u, "published_at") ?? null,
    duration: durMs,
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
    artistName: str(o["artistName"]) ?? str(o["artist"]),
    type: str(o["type"]),
    genre: str(o["genre"]),
    coverUrl: str(o["coverUrl"]),
    createdAt: str(o["createdAt"]),
    releaseDate: str(o["releaseDate"]) ?? null,
    credits: Array.isArray(o["credits"]) ? o["credits"] : [],
    songs: songsArr.map((s, i) => normalizeCollectionSong(s, i)),
  };
}

/* ----------------------------- Fetch ----------------------------- */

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
  const tasks = ids.map((songId) =>
    fetch(`${BASE}/songs/${songId}`, { cache: "no-store" })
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

/* ------------------------- Cálculo estado ------------------------ */
/**
 * Regla de prioridad final (“estado efectivo” consumido por la UI):
 * 1) Bloqueado-admin
 * 2) No-disponible-región
 * 3) Programado (fecha/hora a futuro)  ← prioridad sobre Publicado
 * 4) Publicado
 *
 * Con esto cumplimos:
 * - CA1: solo existen estos estados.
 * - CA2: Programado → Publicado ocurre automáticamente al llegar publishedAt.
 * - CA3: prioridad Programado > Publicado y la UI consume únicamente el efectivo.
 */


function parsePublishedAtToEpoch(publishedAt: string | null | undefined): number | null {
  if (!publishedAt) return null;

  // 1. Intento ISO / nativo
  const direct = Date.parse(publishedAt);
  if (!Number.isNaN(direct)) {
    return direct;
  }

  // 2. Intento formato DD/MM/YYYY (ej: "21/10/2025")
  //    Partimos en día/mes/año y construimos una fecha local.
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(publishedAt.trim());
  if (m) {
    const day = Number(m[1]);
    const month0 = Number(m[2]) - 1; // JS months 0-11
    const year = Number(m[3]);
    const d = new Date(year, month0, day, 0, 0, 0);
    return d.getTime();
  }

  // Si nada matchea, devolvemos null
  return null;
}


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

  // normalizamos publishedAt a epoch ms aunque venga "21/10/2025"
  const ts = parsePublishedAtToEpoch(item.publishedAt ?? null);

  // Si hay fecha futura -> Programado
  if (ts !== null && ts > now.getTime()) {
    return "Programado";
  }

  // Si la fecha ya pasó o no hay fecha pero isPublished=true -> Publicado
  if (item.isPublished || (ts !== null && ts <= now.getTime())) {
    return "Publicado";
  }

  // fallback
  return "Programado";
}
/* ------------------ Update metadata (playlist) ------------------- */

export type UpdatePlaylistMetadataPayload = { description: string };

export async function updatePlaylistDescription(
  token: string,
  playlistId: string,
  payload: UpdatePlaylistMetadataPayload
) {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_CONTENT_API}/playlists/${playlistId}/metadata`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    type ErrShape = { detail?: string };
    let msg = `Error ${res.status}`;
    try {
      const err = (await res.json()) as unknown;
      if (isObj(err) && typeof (err as ErrShape).detail === "string") {
        msg = (err as ErrShape).detail as string;
      }
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return (await res.json()) as { data: unknown };
}

/* --------- Endpoints auxiliares tipados para “Resumen” ----------- */

export async function fetchSongById(id: string): Promise<SongDetail> {
  const { data } = await apiGET<{ data: unknown }>(`songs/${id}`);
  const s = mapSong(data);
  if (!s) throw new Error("Song not found");
  return s;
}

export async function fetchCollectionById(id: string): Promise<CollectionWithSongs> {
  const { data } = await apiGET<{ data: unknown }>(`collections/${id}`);
  const c = normalizeCollection(data);
  return {
    id: c.id,
    name: c.name,
    artistName: c.artistName ?? "",
    type: (c.type || "").toLowerCase(),
    coverUrl: c.coverUrl ?? null,
    releaseDate: c.releaseDate ?? null,
    songs: c.songs.map((s) => ({
      id: s.id,
      title: s.title,
      duration: typeof s.duration === "number" ? s.duration : undefined,
      order: s.order,
    })),
  };
}

export type CollectionAppearance = {
  id: string;
  name: string;
  artistName?: string;
  type: string;
  year: number | null;
  position: number; // 1-based
};

export async function fetchCollectionsContainingSong(
  songId: string
): Promise<CollectionAppearance[]> {
  const cols = await fetchCollections();
  const appearances: CollectionAppearance[] = [];

  cols.forEach((c) => {
    const match = (c.songs || []).find((s) => String(s.id) === String(songId));
    if (match) {
      const year = c.releaseDate ? new Date(c.releaseDate).getFullYear() : null;
      appearances.push({
        id: c.id,
        name: c.name,
        artistName: c.artistName,
        type: (c.type || "").toLowerCase(),
        year,
        position: (match.order ?? 0) + 1,
      });
    }
  });

  return appearances;
}
