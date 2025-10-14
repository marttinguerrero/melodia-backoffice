// src/app/admin/catalog/playlists/[id]/page.tsx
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
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EffectiveStatusChip from "@/app/components/EffectiveStatusChip";
import {
  effectiveStatus,
  fetchPlaylist,
  fetchSongMany,
  type Playlist,
  type Song,
} from "@/lib/contentApi";

function msToMinSec(ms?: number) {
  if (!ms || ms <= 0) return "—";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

type Track = {
  id: string;
  title: string;
  artist?: string;
  duration?: number;
  position: number;
};

export default function PlaylistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [pl, setPl] = useState<Playlist | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [tab, setTab] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setError(null);
        const p = await fetchPlaylist(id);
        setPl(p);

        // Intentamos expandir canciones si la playlist tiene IDs
        const ids: string[] = Array.isArray(p.songs)
          ? p.songs
              .map((s) =>
                typeof s === "string" ? s : s?.songId ?? s?._id ?? s?.id ?? null
              )
              .filter((x): x is string => typeof x === "string")
          : [];

        if (ids.length > 0) {
          const songs: Song[] = await fetchSongMany(ids);
          const map = new Map(songs.map((s) => [s.id, s]));
          const t: Track[] = ids.map((sid, idx) => {
            const s = map.get(sid);
            return {
              id: sid,
              title: s?.title ?? "(sin título)",
              artist: s?.mainArtist,
              duration: s?.duration,
              position: idx + 1,
            };
          });
          setTracks(t);
        } else {
          setTracks([]);
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Error");
      }
    }
    load();
  }, [id]);

  const status = useMemo(() => {
    if (!pl) return "Programado";
    return effectiveStatus(
      { publishedAt: pl.publishedAt ?? null, isPublished: pl.isPublished },
      new Date(),
      "GLOBAL"
    );
  }, [pl]);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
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

      {!pl ? (
        <Typography>Cargando…</Typography>
      ) : (
        <>
          <Box sx={{ mb: 2 }}>
            <Typography variant="h6">{pl.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {pl.ownerName ?? pl.ownerId ?? "—"}
            </Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2">
                Publicado: {pl.publishedAt ? new Date(pl.publishedAt).toLocaleString() : "—"}
              </Typography>
              <EffectiveStatusChip status={status} />
            </Stack>
          </Box>

          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
            <Tab label="Resumen" />
            <Tab label="Disponibilidad" />
            <Tab label="Apariciones" />
          </Tabs>

          {/* Resumen */}
          {tab === 0 && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Metadatos
              </Typography>
              <Table size="small" sx={{ maxWidth: 560 }}>
                <TableBody>
                  <TableRow>
                    <TableCell width={160}>Título</TableCell>
                    <TableCell>{pl.title}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Descripción</TableCell>
                    <TableCell>{pl.description ?? "—"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Owner</TableCell>
                    <TableCell>{pl.ownerName ?? pl.ownerId ?? "—"}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>

              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle1" gutterBottom>
                Canciones
              </Typography>
              {tracks.length === 0 ? (
                <Typography>No hay canciones en la colección.</Typography>
              ) : (
                <Table size="small">
                  <TableBody>
                    {tracks.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell width={50}>{t.position}</TableCell>
                        <TableCell>
                          <Button
                            component={Link}
                            href={`/admin/catalog/songs/${t.id}`}
                            size="small"
                          >
                            {t.title}
                          </Button>
                          <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                            {t.artist ?? "—"}
                          </Typography>
                        </TableCell>
                        <TableCell width={100} align="right">
                          {msToMinSec(t.duration)}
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

          {/* Disponibilidad */}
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

          {/* Apariciones de la colección (playlists que contengan canciones de esta colección) */}
          {tab === 2 && (
            <Box>
              <Typography variant="body2" color="text.secondary">
                Aún no implementado: requiere endpoint de agregación en la API.
              </Typography>
            </Box>
          )}
        </>
      )}
    </Container>
  );
}
