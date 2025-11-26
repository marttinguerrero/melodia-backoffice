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
  mainArtist?: string; // sin null en el tipo
  duration?: number; // milisegundos si aplica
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

export type AdminBlock = {
  enabled: boolean;
  scope: "global" | "regions";
  regions: string[];
  reasonCode?: string | null;
  at?: string | null; // ISO si el backend lo serializa
  by?: string | null;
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

  // fecha/hora de lanzamiento
  releaseDate?: string | null;

  // ventana no-disponible
  noDisponibleDesde?: string | null;
  noDisponibleHasta?: string | null;

  availableCountries?: string[]; // calculado en backend
  availableInCountries?: string[] | null;
  notAvailableInCountries?: string[] | null;

  // ✅ NUEVO: bloqueo admin (viene del backend con alguno de estos nombres)
  adminBlocked?: boolean;        // flag derivada (compat)
  adminBlock?: AdminBlock | null; // ✅ la data real

  // estado efectivo según reglas del backend (opcional)
  effectiveStatus?: EffectiveStatus;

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
  songs: {
    id: string;
    title: string;
    duration?: number | string;
    order: number;
  }[];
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

/**
 * El backend usa strings tipo "publicado", "programado",
 * "no-disponible-region", "bloqueado-admin".
 * Acá los normalizamos a nuestro union con mayúsculas y tilde.
 */
function normalizeEffectiveStatus(
  raw?: string | null
): EffectiveStatus | undefined {
  if (!raw) return undefined;
  const v = raw.toLowerCase();
  switch (v) {
    case "publicado":
      return "Publicado";
    case "programado":
      return "Programado";
    case "no-disponible-region":
    case "no-disponible-región":
      return "No-disponible-región";
    case "bloqueado-admin":
      return "Bloqueado-admin";
    default:
      return undefined;
  }
}

/* --- HTTP base (con proxy /api/content) --- */

async function apiGET<T>(path: string): Promise<T> {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const r = await fetch(`${basePath}/api/content/${path}`, {
    cache: "no-store",
  });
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
    earlyReleaseDate:
      str(o["earlyReleaseDate"]) ?? str(o["early_release_date"]) ?? null,
  };
}

function normalizeAdminBlock(input: unknown): AdminBlock | null {
  const o = asObj(input);
  const enabled = bool(o["enabled"]);
  if (!enabled) return null;

  const scopeRaw = str(o["scope"]) ?? "global";
  const scope: "global" | "regions" = scopeRaw === "regions" ? "regions" : "global";

  const regions = Array.isArray(o["regions"]) ? (o["regions"] as unknown[]).map(String) : [];

  return {
    enabled: true,
    scope,
    regions,
    reasonCode: str(o["reasonCode"]) ?? null,
    // soporta que venga at como string o como objeto
    at: str(o["at"]) ?? null,
    by: str(o["by"]) ?? null,
  };
}
function normalizeCollection(input: unknown): Collection {
  const o = asObj(input);

  // agarramos el objeto venga con el nombre que venga
  const adminBlock =
    normalizeAdminBlock(o["adminBlock"]) ??
    normalizeAdminBlock(o["admin_block"]) ??
    normalizeAdminBlock(o["adminBlocked"]) ??     // 👈 a veces viene acá como objeto
    normalizeAdminBlock(o["admin_blocked"]) ??
    null;

  const adminBlocked =
    bool(o["adminBlocked"]) ||
    bool(o["admin_blocked"]) ||
    bool(o["bloqueado_admin"]) ||
    bool(o["blockedByAdmin"]) ||
    Boolean(adminBlock?.enabled); // ✅ si vino como objeto

  return {
    id: str(o["id"]) ?? str(o["_id"]) ?? "",
    name: str(o["name"]) ?? "(sin nombre)",
    artistId: str(o["artistId"]),
    artistName: str(o["artistName"]) ?? str(o["artist"]),
    type: str(o["type"]),
    genre: str(o["genre"]),
    coverUrl: str(o["coverUrl"]),
    createdAt: str(o["createdAt"]),
    adminBlocked,
    adminBlock,
    releaseDate: str(o["releaseDate"]) ?? null,
    noDisponibleDesde: str(o["noDisponibleDesde"]) ?? null,
    noDisponibleHasta: str(o["noDisponibleHasta"]) ?? null,

    // ✅ admin block (soportamos varios nombres posibles del backend)
    // NUEVO: países
    availableCountries: Array.isArray(o["availableCountries"])
      ? (o["availableCountries"] as unknown[]).map(String)
      : [],
    availableInCountries: Array.isArray(o["availableInCountries"])
      ? (o["availableInCountries"] as unknown[]).map(String)
      : null,
    notAvailableInCountries: Array.isArray(o["notAvailableInCountries"])
      ? (o["notAvailableInCountries"] as unknown[]).map(String)
      : null,

    credits: Array.isArray(o["credits"]) ? o["credits"] : [],
    songs: (Array.isArray(o["songs"]) ? o["songs"] : []).map((s, i) =>
      normalizeCollectionSong(s, i)
    ),
  };
}



/* ------------ parse robusto para fechas (helper común) ----------- */

function parseDateTimeFlexible(value?: string | null): number | null {
  if (!value) return null;
  const raw = value.trim();
  if (!raw) return null;

  // 1) Intento directo
  let ts = Date.parse(raw);
  if (!Number.isNaN(ts)) return ts;

  // 2) "YYYY-MM-DD HH:mm:ss" -> "YYYY-MM-DDTHH:mm:ss"
  const isoSpace = /^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(:\d{2})?)/.exec(raw);
  if (isoSpace) {
    ts = Date.parse(`${isoSpace[1]}T${isoSpace[2]}`);
    if (!Number.isNaN(ts)) return ts;
  }

  // 3) Sólo fecha "YYYY-MM-DD"
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (isoDate) {
    const year = Number(isoDate[1]);
    const month0 = Number(isoDate[2]) - 1;
    const day = Number(isoDate[3]);
    return new Date(year, month0, day, 0, 0, 0).getTime();
  }

  // 4) "DD/MM/YYYY" (ignoramos hora)
  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(raw);
  if (dmy) {
    const day = Number(dmy[1]);
    const month0 = Number(dmy[2]) - 1;
    const year = Number(dmy[3]);
    return new Date(year, month0, day, 0, 0, 0).getTime();
  }

  return null;
}

/* ------------------------- Cálculo estado ------------------------ */
const ALL_COUNTRY_CODES = [
  "DE","SA","AR","AU","AT","BE","BO","BR","CA","CL","CN","CO","KR","DK","EC",
  "EG","AE","ES","US","PH","FI","FR","GR","IN","ID","IL","IT","JP","KE","MY",
  "MX","NG","NO","NZ","NL","PA","PY","PE","PL","PT","GB","SG","ZA","SE","CH",
  "TH","TR","UY","VE","VN",
];

export function collectionEffectiveStatus(
  col: Collection,
  now: Date = new Date()
): EffectiveStatus {
  // ✅ primero gana el bloqueo admin
  if (col.adminBlocked) return "Bloqueado-admin";

  const nowTs = now.getTime();

  const relTs = parseDateTimeFlexible(col.releaseDate ?? null);
  const fromTs = parseDateTimeFlexible(col.noDisponibleDesde ?? null);
  const toTs = parseDateTimeFlexible(col.noDisponibleHasta ?? null);

  const hasRel = relTs !== null;
  const hasFrom = fromTs !== null;
  const hasTo = toTs !== null;

  // --- detectar restricciones de país ---
  let hasGeoRestrictions = false;

  if (
    Array.isArray(col.notAvailableInCountries) &&
    col.notAvailableInCountries.length > 0
  ) {
    hasGeoRestrictions = true;
  } else if (
    Array.isArray(col.availableCountries) &&
    col.availableCountries.length > 0
  ) {
    const blocked = ALL_COUNTRY_CODES.filter(
      (code) => !col.availableCountries!.includes(code)
    );
    hasGeoRestrictions = blocked.length > 0;
  }

  // 1) Ventana global "no disponible en ningún país"
  if (hasFrom && hasTo && fromTs! <= nowTs && nowTs <= toTs!) {
    return "No-disponible-región";
  }

  // 2) releaseDate a futuro -> Programado
  if (hasRel && relTs! > nowTs) {
    return "Programado";
  }

  // 3) Ya está publicada y tiene restricciones
  if (hasGeoRestrictions) {
    return "No-disponible-región";
  }

  return "Publicado";
}




/**
 * Esta función se usa en otras pantallas (listas) donde sólo tenemos
 * publishedAt + flags simples. La dejamos igual pero usando el helper.
 */
function parsePublishedAtToEpoch(
  publishedAt: string | null | undefined
): number | null {
  return parseDateTimeFlexible(publishedAt ?? null);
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

  const ts = parsePublishedAtToEpoch(item.publishedAt ?? null);

  if (ts !== null && ts > now.getTime()) {
    return "Programado";
  }

  if (item.isPublished || (ts !== null && ts <= now.getTime())) {
    return "Publicado";
  }

  return "Programado";
}

/* ----------------------------- Fetch ----------------------------- */
export async function fetchSongs(): Promise<Song[]> {
  const { data } = await apiGET<{ data: unknown[] }>(
    "songs?includeUnpublished=true"
  );
  const list = Array.isArray(data) ? data : [];
  return list.map(mapSong).filter((s): s is Song => s !== null);
}

export async function fetchSong(id: string): Promise<Song> {
  const { data } = await apiGET<{ data: unknown }>(
    `songs/${id}?includeUnpublished=true`
  );
  const s = mapSong(data);
  if (!s) throw new Error("Song not found");
  return s;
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
  // 👉 cambio importante: para el backoffice queremos ver TODO, incluso programados
  const { data } = await apiGET<{ data: unknown[] }>(
    "collections?includeUnpublished=true"
  );
  return (Array.isArray(data) ? data : []).map(normalizeCollection);
}

export async function fetchCollection(id: string): Promise<Collection> {
  // incluir contenido programado / no publicado también
  const { data } = await apiGET<{ data: unknown }>(
    `collections/${id}?includeUnpublished=true`
  );
  return normalizeCollection(data);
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

export type PublicationWindowPayload = {
  releaseDate?: string | null;
  noDisponibleDesde?: string | null;
  noDisponibleHasta?: string | null;
};

/* --------- Endpoints auxiliares tipados para “Resumen” ----------- */

export async function fetchSongById(id: string): Promise<SongDetail> {
  const { data } = await apiGET<{ data: unknown }>(`songs/${id}`);
  const s = mapSong(data);
  if (!s) throw new Error("Song not found");
  return s;
}

export async function fetchCollectionById(
  id: string
): Promise<CollectionWithSongs> {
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
      const year = c.releaseDate
        ? new Date(c.releaseDate).getFullYear()
        : null;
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

export async function updateCollectionPublicationWindow(
  collectionId: string,
  payload: PublicationWindowPayload
): Promise<Collection> {
  const r = await fetch(`${BASE}/collections/${collectionId}/publication-window`, {
    method: "PUT",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!r.ok) {
    const txt = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status}${txt ? `: ${txt}` : ""}`);
  }

  // El backend devuelve { data: collection_serialized }
  const json = (await r.json()) as unknown;
  const o = asObj(json);
  const data = o["data"];
  return normalizeCollection(data);
}

export type UpdateCollectionGeoPayload = {
  availableInCountries?: string[] | null;
  notAvailableInCountries?: string[] | null;
};

export async function updateCollectionGeo(
  collectionId: string,
  payload: UpdateCollectionGeoPayload
): Promise<Collection> {
  const r = await fetch(`${BASE}/collections/${collectionId}`, {
    method: "PUT",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!r.ok) {
    const txt = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status}${txt ? `: ${txt}` : ""}`);
  }

  const json = (await r.json()) as unknown;
  const o = asObj(json);
  const data = o["data"];
  return normalizeCollection(data);
}




export type AdminBlockPayload = {
  blocked: boolean;
  scope?: "global" | "regions";
  regions?: string[] | null;
  reasonCode?: string | null;
};

export async function setCollectionAdminBlock(
  collectionId: string,
  payload: AdminBlockPayload
): Promise<Collection> {
  const r = await fetch(`${BASE}/collections/${collectionId}/admin-block`, {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!r.ok) {
    const txt = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status}${txt ? `: ${txt}` : ""}`);
  }

  const json = (await r.json()) as unknown;
  const o = asObj(json);
  return normalizeCollection(o["data"]);
}
