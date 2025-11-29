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
  fetchCollections,
  type Playlist,
  type Song,
  type Collection,
} from "@/lib/contentApi";
import SongMetricsPanel from "@/app/components/metrics/SongMetricsPanel";

function msToMinSec(ms?: number | null) {
  if (ms == null || ms <= 0) return "—";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

type MemberCollection = {
  id: string;
  name: string;
  year: number | null;
  position: number | null; // 1-based
};

export default function SongDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [song, setSong] = useState<Song | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [memberOf, setMemberOf] = useState<MemberCollection[]>([]);
  const [tab, setTab] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setError(null);

        // Canción
        const s = await fetchSong(id);
        setSong(s);

        // Apariciones en Playlists
        const pls = await fetchPlaylists();
        const appears = pls.filter((p) =>
          Array.isArray(p.songs)
            ? p.songs.some((ref) => {
                const v =
                  typeof ref === "string"
                    ? ref
                    : ref && typeof ref === "object"
                    ? (ref.songId ?? (ref as { id?: string }).id ?? (ref as { _id?: string })._id)
                    : undefined;
                return v === id;
              })
            : false
        );
        setPlaylists(appears);

        // Colección + año + posición (para Resumen)
        const cols = await fetchCollections();
        const members: MemberCollection[] = cols
          .map((c: Collection) => {
            const match =
              Array.isArray(c.songs) &&
              c.songs.find((cs) => String(cs.id ?? "") === String(id));
            if (!match) return null;
            const release = c.releaseDate ? new Date(c.releaseDate) : null;
            const year = release ? release.getFullYear() : null;
            const pos =
              typeof match.order === "number" ? match.order + 1 : null;
            return { id: c.id, name: c.name, year, position: pos };
          })
          .filter((x): x is MemberCollection => x !== null);
        setMemberOf(members);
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

  const primaryMembership: MemberCollection | null =
    memberOf.length > 0 ? memberOf[0] : null;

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
              {primaryMembership
                ? ` · ${primaryMembership.name}${
                    primaryMembership.year ? ` (${primaryMembership.year})` : ""
                  }`
                : ""}
            </Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2">
                {primaryMembership?.position
                  ? `Posición: ${primaryMembership.position}`
                  : "Posición: —"}
              </Typography>
              <Typography variant="body2">Duración: {msToMinSec(song.duration ?? null)}</Typography>
              <EffectiveStatusChip status={status} />
            </Stack>
          </Box>

          {/* CA 1: Pestañas */}
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
            <Tab label="Resumen" />
            <Tab label="Disponibilidad" />
            <Tab label="Apariciones" />
            <Tab label="Auditoría" />
            <Tab label="Métricas" />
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
                    <TableCell>
                      {primaryMembership ? (
                        <>
                          <Link href={`/admin/catalog/collections/${primaryMembership.id}`}>
                            {primaryMembership.name}
                          </Link>
                          {primaryMembership.year ? ` (${primaryMembership.year})` : ""}
                        </>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Posición</TableCell>
                    <TableCell>{primaryMembership?.position ?? "—"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Duración</TableCell>
                    <TableCell>{msToMinSec(song.duration ?? null)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
              <Divider sx={{ my: 2 }} />
              <Stack direction="row" spacing={1}>
                <Button variant="outlined" disabled>
                  Editar metadatos
                </Button>
                {primaryMembership && (
                  <Button
                    variant="outlined"
                    component={Link}
                    href={`/admin/catalog/collections/${primaryMembership.id}`}
                    title="Abrir detalle de la colección"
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
              </Typography>
            </Box>
          )}

          {/* Apariciones (Playlists públicas que la contienen) */}
          {tab === 2 && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Aparece en
              </Typography>
              {playlists.length === 0 ? (
                <Typography>No figura en colecciones públicas.</Typography>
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
              </Typography>
            </Box>
          )}
          {/* Métricas (CA1) */}
          {tab === 4 && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Métricas de la canción
              </Typography>
              <SongMetricsPanel songId={id} />
            </Box>
          )}

        </>
      )}
    </Container>
  );
}
