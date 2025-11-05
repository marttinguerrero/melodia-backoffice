"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Container,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
  Tabs,
  Tab,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EffectiveStatusChip from "@/app/components/EffectiveStatusChip";
import { fetchPlaylists, type Playlist } from "@/lib/contentApi";

/* ---------- Tipos locales (sin any) ---------- */

type ApiCollectionSong = {
  id?: string;
  _id?: string;
  songId?: string;
  title: string;
  artist?: string;
  duration?: string | number; // puede venir "3:45", 225 (s) o 225000 (ms)
  order?: number;
};

type ApiCollection = {
  id?: string;
  _id?: string;
  name: string;
  artistName?: string;
  artist?: string;
  releaseDate?: string | null;
  coverUrl?: string | null;
  type?: string | null;
  songs?: ApiCollectionSong[];
};

type CollectionSong = {
  id: string;
  title: string;
  artist?: string;
  duration?: string | number;
  order: number;
};

type Collection = {
  id: string;
  name: string;
  artistName?: string;
  releaseDate?: string | null;
  coverUrl?: string | null;
  type?: string | null;
  isPublished: boolean;
  songs: CollectionSong[];
};

/* ---------- Utilidades ---------- */

// Normaliza a "m:ss" aceptando: "m:ss" | segundos | milisegundos
function toMMSS(d?: string | number) {
  if (d === undefined || d === null) return "—";

  if (typeof d === "string") {
    // si ya viene como "3:45", la mostramos tal cual (validación básica)
    const ok = /^\d{1,2}:\d{2}$/.test(d.trim());
    return ok ? d : "—";
  }

  const n = Number(d);
  if (!Number.isFinite(n) || n <= 0) return "—";

  // Heurística: si es grande, lo tratamos como ms → a segundos
  const secs = n > 1000 ? Math.round(n / 1000) : Math.round(n);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function unique<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

/* ---------- Página ---------- */

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [col, setCol] = useState<Collection | null>(null);
  const [tab, setTab] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Para CA4 (Apariciones)
  const [playlists, setPlaylists] = useState<
    { pl: Playlist; includedCount: number }[]
  >([]);

  useEffect(() => {
    async function load() {
      setError(null);
      try {
        // colección
        const r = await fetch(`/api/content/collections/${id}`, { cache: "no-store" });
        if (!r.ok) {
          const txt = await r.text().catch(() => "");
          throw new Error(`HTTP ${r.status}${txt ? ` – ${txt.slice(0, 120)}` : ""}`);
        }
        const json: { data: ApiCollection } = await r.json();
        const data = json.data;

        const songsApi = Array.isArray(data.songs) ? data.songs : [];
        const songs: CollectionSong[] = songsApi.map((s, i) => ({
          id: (s.id ?? s._id ?? s.songId ?? "") as string,
          title: s.title,
          artist: s.artist,
          duration: s.duration,
          order: typeof s.order === "number" ? s.order : i,
        }));

        const parsed: Collection = {
          id: (data.id ?? data._id) as string,
          name: data.name,
          artistName: data.artistName ?? data.artist,
          releaseDate: data.releaseDate ?? null,
          coverUrl: data.coverUrl ?? null,
          type: data.type ?? null,
          isPublished: Boolean(data.releaseDate),
          songs,
        };

        setCol(parsed);

        // playlists (Apariciones): públicas que contengan ≥1 canción de la colección
        const pls = await fetchPlaylists();
        const songIds = unique(songs.map((s) => String(s.id)));
        const matches = pls
          .filter((p) => p.isPublished)
          .map((p) => {
            const ids = (Array.isArray(p.songs) ? p.songs : [])
              .map((ref) =>
                typeof ref === "string"
                  ? ref
                  : (ref.songId ?? ref._id ?? ref.id) ?? ""
              )
              .map((v) => String(v));
            const included = ids.filter((sid) => songIds.includes(sid)).length;
            return { pl: p, includedCount: included };
          })
          .filter((x) => x.includedCount > 0)
          .sort((a, b) => b.includedCount - a.includedCount);
        setPlaylists(matches);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error");
      }
    }
    load();
  }, [id]);

  const status = useMemo<"Publicado" | "Programado">(
    () => (!col ? "Programado" : col.isPublished ? "Publicado" : "Programado"),
    [col]
  );

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      {/* Header + volver */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <Button onClick={() => router.push("/admin/catalog")} startIcon={<ArrowBackIcon />}>
          Volver
        </Button>
        <Typography variant="h5">Detalle de Colección</Typography>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {!col ? (
        <Typography>Cargando…</Typography>
      ) : (
        <>
          {/* Encabezado corto */}
          <Box sx={{ mb: 2, display: "flex", gap: 2, alignItems: "flex-start" }}>
            {/* Cover si existe */}
            <Box
              sx={{
                width: 160,
                height: 160,
                bgcolor: "grey.100",
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {col.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={col.coverUrl}
                  alt={col.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : null}
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h6" noWrap>
                {col.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {col.artistName ?? "—"}
              </Typography>
              <Stack direction="row" spacing={2} sx={{ mt: 1 }} alignItems="center">
                <Typography variant="body2">
                  Tipo: {col.type ? col.type : "—"}
                </Typography>
                <Typography variant="body2">
                  Publicado:{" "}
                  {col.releaseDate ? new Date(col.releaseDate).toLocaleDateString() : "—"}
                </Typography>
                <EffectiveStatusChip status={status} />
              </Stack>
            </Box>
          </Box>

          {/* CA 1: Pestañas */}
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
            <Tab label="Resumen" />
            <Tab label="Disponibilidad" />
            <Tab label="Apariciones" />
            <Tab label="Auditoría" />
          </Tabs>

          {/* CA 2: Resumen (lista de canciones con posición + duración) */}
          {tab === 0 && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Canciones
              </Typography>
              {col.songs.length === 0 ? (
                <Typography>No hay canciones.</Typography>
              ) : (
                <Table size="small">
                  <TableBody>
                    {col.songs
                      .slice()
                      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                      .map((s, i) => (
                        <TableRow key={`${s.id}-${i}`} hover>
                          <TableCell width={50}>{(s.order ?? i) + 1}</TableCell>
                          <TableCell>
                            <Button component={Link} href={`/admin/catalog/songs/${s.id}`} size="small">
                              {s.title}
                            </Button>
                            <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                              {s.artist ?? "—"}
                            </Typography>
                          </TableCell>
                          <TableCell width={100} align="right">
                            {toMMSS(s.duration)}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              )}
              <Divider sx={{ my: 2 }} />
              <Stack direction="row" spacing={1}>
                <Button variant="outlined" disabled>
                  Editar metadatos
                </Button>
              </Stack>
            </Box>
          )}

          {/* CA 3: Disponibilidad */}
          {tab === 1 && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Estado efectivo
              </Typography>
              <EffectiveStatusChip status={status} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                * Vista por región/ventana no disponible aún en la API.
              </Typography>
            </Box>
          )}

          {/* CA 4: Apariciones (Playlists que contienen canciones de esta colección) */}
          {tab === 2 && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Playlists que incluyen canciones de esta colección
              </Typography>
              {playlists.length === 0 ? (
                <Typography>No aparece en playlists públicas.</Typography>
              ) : (
                <Table size="small">
                  <TableBody>
                    {playlists.map(({ pl, includedCount }) => (
                      <TableRow key={pl.id} hover>
                        <TableCell>
                          <Button component={Link} href={`/admin/catalog/playlists/${pl.id}`} size="small">
                            {pl.title}
                          </Button>
                        </TableCell>
                        <TableCell width={180}>
                          Owner: {pl.ownerName ?? pl.ownerId ?? "—"}
                        </TableCell>
                        <TableCell width={140} align="right">
                          {includedCount} de {Array.isArray(pl.songs) ? pl.songs.length : 0}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Box>
          )}

          {/* CA 5: Auditoría (colecciones no tienen) */}
          {tab === 3 && (
            <Box>
              <Typography variant="body2" color="text.secondary">
                Las colecciones no tienen auditoría. La auditoría aplica solo a canciones
                (bloqueos y cambios de disponibilidad por región).
              </Typography>
            </Box>
          )}
        </>
      )}
    </Container>
  );
}
