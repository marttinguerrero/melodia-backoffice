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
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EffectiveStatusChip from "@/app/components/EffectiveStatusChip";

type ApiCollectionSong = {
  id?: string;
  _id?: string;
  songId?: string;
  title: string;
  artist?: string;
  duration?: string | number;
  order?: number;
};

type ApiCollection = {
  id?: string;
  _id?: string;
  name: string;
  artistName?: string;
  artist?: string;
  releaseDate?: string | null;
  songs?: ApiCollectionSong[];
};

type CollectionSong = {
  id: string;
  title: string;
  artist?: string;
  duration?: string | number;
  order?: number;
};

type Collection = {
  id: string;
  name: string;
  artistName?: string;
  releaseDate?: string | null;
  isPublished: boolean;
  songs: CollectionSong[];
};

function mmss(d?: string | number) {
  if (d == null) return "—";
  if (typeof d === "number") {
    const m = Math.floor(d / 60);
    const s = Math.floor(d % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }
  return d;
}

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [col, setCol] = useState<Collection | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setError(null);
      try {
        const r = await fetch(`/api/content/collections/${id}`, { cache: "no-store" });
        if (!r.ok) {
          const txt = await r.text().catch(() => "");
          throw new Error(`HTTP ${r.status}${txt ? ` – ${txt.slice(0, 120)}` : ""}`);
        }
        const json: { data: ApiCollection } = await r.json();
        const data = json.data;

        const songsApi = Array.isArray(data.songs) ? data.songs : [];
        const songs: CollectionSong[] = songsApi.map((s) => ({
          id: (s.id ?? s._id ?? s.songId) as string,
          title: s.title,
          artist: s.artist,
          duration: s.duration,
          order: s.order,
        }));

        const parsed: Collection = {
          id: (data.id ?? data._id) as string,
          name: data.name,
          artistName: data.artistName ?? data.artist,
          releaseDate: data.releaseDate ?? null,
          isPublished: Boolean(data.releaseDate),
          songs,
        };

        setCol(parsed);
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
          <Box sx={{ mb: 2 }}>
            <Typography variant="h6">{col.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {col.artistName ?? "—"}
            </Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2">
                Publicado: {col.releaseDate ? new Date(col.releaseDate).toLocaleDateString() : "—"}
              </Typography>
              <EffectiveStatusChip status={status} />
            </Stack>
          </Box>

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
                    <TableRow key={`${s.id}-${i}`}>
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
                        {mmss(s.duration)}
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
        </>
      )}
    </Container>
  );
}
