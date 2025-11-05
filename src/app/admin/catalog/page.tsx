"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Container,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Alert,
  Stack,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import {
  fetchSongs,
  fetchPlaylists,
  fetchCollections,
  effectiveStatus,
  type EffectiveStatus,
  type Song,
  type Playlist,
  type Collection,
} from "@/lib/contentApi";
import EffectiveStatusChip from "@/app/components/EffectiveStatusChip";
import EditPlaylistDescriptionButton from "@/app/components/EditPlaylistDescriptionButton";

type Kind = "song" | "playlist" | "collection";

type CatalogRow = {
  id: string;
  kind: Kind;
  title: string;
  mainArtist?: string;                 // <- sin null
  collection?: string;
  publishedAt?: string | null;
  effectiveStatus: EffectiveStatus;
};

export default function CatalogPage() {
  const [rows, setRows] = useState<CatalogRow[]>([]);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | Kind>("all");
  const [status, setStatus] = useState<"all" | EffectiveStatus>("all");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      setBusy(true);
      setError(null);
      try {
        const [songs, playlists, collections] = await Promise.all([
          fetchSongs(),
          fetchPlaylists(),
          fetchCollections(),
        ]);
        const now = new Date();

        const songRows: CatalogRow[] = songs.map((s: Song) => ({
          id: s.id,
          kind: "song",
          title: s.title,
          mainArtist: s.mainArtist ?? undefined,
          collection: s.collectionTitle ?? undefined,
          publishedAt: s.publishedAt ?? null,
          effectiveStatus: effectiveStatus(
            { publishedAt: s.publishedAt ?? null, isPublished: true },
            now,
            "GLOBAL"
          ),
        }));

        const playlistRows: CatalogRow[] = playlists.map((p: Playlist) => ({
          id: p.id,
          kind: "playlist",
          title: p.title,
          mainArtist: p.ownerName ?? undefined,
          collection: undefined,
          publishedAt: p.publishedAt ?? null,
          effectiveStatus: effectiveStatus(
            { publishedAt: p.publishedAt ?? null, isPublished: p.isPublished },
            now,
            "GLOBAL"
          ),
        }));

        const collectionRows: CatalogRow[] = collections.map((c: Collection) => ({
          id: c.id,
          kind: "collection",
          title: c.name,
          mainArtist: c.artistName ?? undefined,
          collection: undefined,
          publishedAt: c.releaseDate ?? null,
          effectiveStatus: effectiveStatus(
            { publishedAt: c.releaseDate ?? null, isPublished: true },
            now,
            "GLOBAL"
          ),
        }));

        setRows([...songRows, ...playlistRows, ...collectionRows]);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Error");
      } finally {
        setBusy(false);
      }
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (kind !== "all" && r.kind !== kind) return false;
      if (status !== "all" && r.effectiveStatus !== status) return false;
      if (!needle) return true;
      const hay = `${r.title} ${r.mainArtist ?? ""} ${r.collection ?? ""}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [rows, q, kind, status]);

  function onChangeKind(ev: SelectChangeEvent<"all" | Kind>) {
    setKind(ev.target.value as "all" | Kind);
  }
  function onChangeStatus(ev: SelectChangeEvent<"all" | EffectiveStatus>) {
    setStatus(ev.target.value as "all" | EffectiveStatus);
  }

  function highlight(text: string, needle: string) {
    if (!needle) return <>{text}</>;
    const low = text.toLowerCase();
    const n = needle.toLowerCase();
    const idx = low.indexOf(n);
    if (idx === -1) return <>{text}</>;
    return (
      <>
        {text.slice(0, idx)}
        <mark>{text.slice(idx, idx + n.length)}</mark>
        {text.slice(idx + n.length)}
      </>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h5" gutterBottom>Catálogo</Typography>

      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <TextField
          placeholder="Buscar por título, artista o colección…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon />
              </InputAdornment>
            ),
          }}
        />
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel id="kind-label">Tipo</InputLabel>
          <Select labelId="kind-label" label="Tipo" value={kind} onChange={onChangeKind}>
            <MenuItem value="all">Todos</MenuItem>
            <MenuItem value="song">Canción</MenuItem>
            <MenuItem value="playlist">Playlist</MenuItem>
            <MenuItem value="collection">Colección</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel id="status-label">Estado</InputLabel>
          <Select labelId="status-label" label="Estado" value={status} onChange={onChangeStatus}>
            <MenuItem value="all">Todos</MenuItem>
            <MenuItem value="Publicado">Publicado</MenuItem>
            <MenuItem value="Programado">Programado</MenuItem>
            <MenuItem value="No-disponible-región">No-disponible-región</MenuItem>
            <MenuItem value="Bloqueado-admin">Bloqueado-admin</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, overflow: "hidden" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Tipo</TableCell>
              <TableCell>Título</TableCell>
              <TableCell>Artista / Owner</TableCell>
              <TableCell>Publicado</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  {busy ? "Cargando…" : "Sin resultados"}
                </TableCell>
              </TableRow>
            )}
            {filtered.map((r) => {
              const href =
                r.kind === "song"
                  ? `/admin/catalog/songs/${r.id}`
                  : r.kind === "playlist"
                  ? `/admin/catalog/playlists/${r.id}`
                  : `/admin/catalog/collections/${r.id}`;
              return (
                <TableRow key={`${r.kind}-${r.id}`} hover>
                  <TableCell>
                    {r.kind === "song" ? "Canción" : r.kind === "playlist" ? "Playlist" : "Colección"}
                  </TableCell>
                  <TableCell>{highlight(r.title, q)}</TableCell>
                  <TableCell>{highlight(r.mainArtist ?? "—", q)}</TableCell>
                  <TableCell>
                    {r.publishedAt ? new Date(r.publishedAt).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell>
                    <EffectiveStatusChip status={r.effectiveStatus} />
                  </TableCell>
                  <TableCell align="right">
                    <Button component={Link} href={href} size="small" variant="outlined">
                      VER
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Box>
    </Container>
  );
}
