// src/app/admin/catalog/page.tsx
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
  fetchPlaylists,
  fetchSongs,
  effectiveStatus,
  type EffectiveStatus,
  type Playlist,
  type Song,
} from "@/lib/contentApi";
import EffectiveStatusChip from "@/app/components/EffectiveStatusChip";

type Kind = "song" | "playlist";

type CatalogRow = {
  id: string;
  kind: Kind;
  title: string;
  mainArtist?: string;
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
        const [songs, playlists] = await Promise.all([fetchSongs(), fetchPlaylists()]);
        const now = new Date();

        const songRows: CatalogRow[] = songs.map((s: Song) => ({
          id: s.id,
          kind: "song",
          title: s.title,
          mainArtist: s.mainArtist,
          collection: s.collectionTitle,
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
          mainArtist: p.ownerName,
          collection: undefined,
          publishedAt: p.publishedAt ?? null,
          effectiveStatus: effectiveStatus(
            { publishedAt: p.publishedAt ?? null, isPublished: p.isPublished },
            now,
            "GLOBAL"
          ),
        }));

        setRows([...songRows, ...playlistRows]);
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
      const hay =
        `${r.title} ${r.mainArtist ?? ""} ${r.collection ?? ""}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [rows, q, kind, status]);

  function onChangeKind(ev: SelectChangeEvent<"all" | Kind>) {
    const v = ev.target.value as "all" | Kind;
    setKind(v);
  }
  function onChangeStatus(ev: SelectChangeEvent<"all" | EffectiveStatus>) {
    const v = ev.target.value as "all" | EffectiveStatus;
    setStatus(v);
  }

  function highlight(text: string, needle: string) {
    if (!needle) return <>{text}</>;
    const low = text.toLowerCase();
    const n = needle.toLowerCase();
    const idx = low.indexOf(n);
    if (idx === -1) return <>{text}</>;
    const a = text.slice(0, idx);
    const b = text.slice(idx, idx + n.length);
    const c = text.slice(idx + n.length);
    return (
      <>
        {a}
        <mark>{b}</mark>
        {c}
      </>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h5" gutterBottom>
        Catálogo
      </Typography>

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
          <Select
            labelId="kind-label"
            label="Tipo"
            value={kind}
            onChange={onChangeKind}
          >
            <MenuItem value="all">Todos</MenuItem>
            <MenuItem value="song">Canción</MenuItem>
            <MenuItem value="playlist">Colección</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel id="status-label">Estado</InputLabel>
          <Select
            labelId="status-label"
            label="Estado"
            value={status}
            onChange={onChangeStatus}
          >
            <MenuItem value="all">Todos</MenuItem>
            <MenuItem value="Publicado">Publicado</MenuItem>
            <MenuItem value="Programado">Programado</MenuItem>
            <MenuItem value="No-disponible-región">No-disponible-región</MenuItem>
            <MenuItem value="Bloqueado-admin">Bloqueado-admin</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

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
                  : `/admin/catalog/playlists/${r.id}`;
              return (
                <TableRow key={`${r.kind}-${r.id}`} hover>
                  <TableCell>{r.kind === "song" ? "Canción" : "Colección"}</TableCell>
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
                      Ver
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
