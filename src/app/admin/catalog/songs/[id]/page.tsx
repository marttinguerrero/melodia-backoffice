// src/app/admin/catalog/songs/[id]/page.tsx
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
  Tab,
  Tabs,
  Typography,
  Table,
  TableBody,
  TableRow,
  TableCell,
  Stack,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EffectiveStatusChip from "@/app/components/EffectiveStatusChip";
import {
  effectiveStatus,
  fetchPlaylists,
  fetchSong,
  type Playlist,
  type Song,
} from "@/lib/contentApi";

function msToMinSec(ms?: number) {
  if (!ms || ms <= 0) return "—";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function SongDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [song, setSong] = useState<Song | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [tab, setTab] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setError(null);
        const s = await fetchSong(id);
        setSong(s);

        // Apariciones: playlists que contengan el id
        const pls = await fetchPlaylists();
        const appears = pls.filter((p) =>
          Array.isArray(p.songs)
            ? p.songs.some((ref) => {
                const v =
                  typeof ref === "string"
                    ? ref
                    : ref && typeof ref === "object"
                    ? (ref.songId ?? ref._id ?? ref.id)
                    : undefined;
                return v === id;
              })
            : false
        );
        setPlaylists(appears);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Error");
      }
    }
    load();
  }, [id]);

  const status = useMemo<ReturnType<typeof effectiveStatus>>(() => {
    if (!song) return "Programado";
    return effectiveStatus(
      { publishedAt: song.publishedAt ?? null, isPublished: true },
      new Date(),
      "GLOBAL"
    );
  }, [song]);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <Button onClick={() => router.push("/admin/catalog")} startIcon={<ArrowBackIcon />}>
          Volver
        </Button>
        <Typography variant="h5">Detalle de Canción</Typography>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {!song ? (
        <Typography> Cargando… </Typography>
      ) : (
        <>
          <Box sx={{ mb: 2 }}>
            <Typography variant="h6">{song.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {song.mainArtist ?? "—"}
              {song.collectionTitle ? ` · ${song.collectionTitle}` : ""}
            </Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2">Duración: {msToMinSec(song.duration)}</Typography>
              <Typography variant="body2">
                Publicado: {song.publishedAt ? new Date(song.publishedAt).toLocaleString() : "—"}
              </Typography>
              <EffectiveStatusChip status={status} />
            </Stack>
          </Box>

          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
            <Tab label="Resumen" />
            <Tab label="Disponibilidad" />
            <Tab label="Apariciones" />
            <Tab label="Auditoría" />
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
                    <TableCell>{song.title}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Artista(s)</TableCell>
                    <TableCell>{song.mainArtist ?? "—"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Colección</TableCell>
                    <TableCell>{song.collectionTitle ?? "—"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Duración</TableCell>
                    <TableCell>{msToMinSec(song.duration)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
              <Divider sx={{ my: 2 }} />
              <Stack direction="row" spacing={1}>
                <Button variant="outlined" disabled>
                  Editar metadatos
                </Button>
                {song.collectionTitle && (
                  <Button
                    variant="outlined"
                    component={Link}
                    href="#"
                    disabled
                    title="Abrir detalle de la colección (no implementado)"
                  >
                    Abrir Colección
                  </Button>
                )}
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

          {/* Apariciones */}
          {tab === 2 && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Aparece en
              </Typography>
              {playlists.length === 0 ? (
                <Typography> No figura en colecciones públicas. </Typography>
              ) : (
                <Table size="small" sx={{ maxWidth: 700 }}>
                  <TableBody>
                    {playlists.map((p) => (
                      <TableRow key={p.id} hover>
                        <TableCell width={120}>Playlist</TableCell>
                        <TableCell>{p.title}</TableCell>
                        <TableCell width={160}>
                          Owner: {p.ownerName ?? p.ownerId ?? "—"}
                        </TableCell>
                        <TableCell width={90} align="right">
                          <Button
                            component={Link}
                            href={`/admin/catalog/playlists/${p.id}`}
                            size="small"
                          >
                            Ver
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Box>
          )}

          {/* Auditoría */}
          {tab === 3 && (
            <Box>
              <Typography variant="body2" color="text.secondary">
                Solo canciones: se listarán cambios de bloqueo/admin y disponibilidad por región.
                (Aún no disponible en la API.)
              </Typography>
            </Box>
          )}
        </>
      )}
    </Container>
  );
}
