"use client";

import { useEffect, useMemo, useState } from "react";
import BackToAdminButton from "@/app/components/BackToAdminButton";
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
  collectionEffectiveStatus,   // 👈 import nuevo
  type EffectiveStatus,
  type Song,
  type Playlist,
  type Collection,
} from "@/lib/contentApi";
import EffectiveStatusChip from "@/app/components/EffectiveStatusChip";

type Kind = "song" | "playlist" | "collection";

type CatalogRow = {
  id: string;
  kind: Kind;
  title: string;
  mainArtist?: string;
  collection?: string;
  publishedAt?: string | null;
  effectiveStatus: EffectiveStatus;
};

type SongMetaFromCollection = {
  title: string;
  mainArtist?: string;
  collectionName?: string;
  effectivePublishedAt: string | null;
  hasGeoRestrictions: boolean;
  hasAdminBlock: boolean; // 👈 nuevo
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
  
        // 🌟 Info agregada desde las colecciones (incluye programadas)
  
        const songMetaFromCollections = new Map<string, SongMetaFromCollection>();

        for (const c of collections) {
          const colRelease = c.releaseDate ?? null;
          const colStatus = collectionEffectiveStatus(c, now);
          const colHasGeo = colStatus === "No-disponible-región";
          const colHasAdmin = colStatus === "Bloqueado-admin";
        
          for (const cs of c.songs ?? []) {
            const effective = cs.earlyReleaseDate ?? colRelease ?? null;
            const existing = songMetaFromCollections.get(cs.id);
        
            if (!existing) {
              songMetaFromCollections.set(cs.id, {
                title: cs.title,
                mainArtist: cs.artist ?? c.artistName ?? undefined,
                collectionName: c.name,
                effectivePublishedAt: effective,
                hasGeoRestrictions: colHasGeo,
                hasAdminBlock: colHasAdmin,
              });
            } else {
              // mantenemos la fecha más temprana
              let effectivePublishedAt = existing.effectivePublishedAt;
              if (
                effective &&
                (!existing.effectivePublishedAt ||
                  Date.parse(effective) < Date.parse(existing.effectivePublishedAt))
              ) {
                effectivePublishedAt = effective;
              }
        
              songMetaFromCollections.set(cs.id, {
                ...existing,
                collectionName: c.name,
                effectivePublishedAt,
                mainArtist: existing.mainArtist ?? cs.artist ?? c.artistName ?? undefined,
                hasGeoRestrictions: existing.hasGeoRestrictions || colHasGeo,
                hasAdminBlock: existing.hasAdminBlock || colHasAdmin,
              });
            }
          }
        }
  
        // IDs de todas las canciones: las del endpoint + las que están en colecciones
        const allSongIds = new Set<string>();
        for (const s of songs) {
          allSongIds.add(s.id);
        }
        for (const songId of songMetaFromCollections.keys()) {
          allSongIds.add(songId);
        }
  
        // 🔹 Filas de canciones usando unión: /songs + collections.songs
        const songRows: CatalogRow[] = Array.from(allSongIds).map((songId) => {
          const s = songs.find((x) => x.id === songId);
          const fromCol = songMetaFromCollections.get(songId);
        
          const title = s?.title ?? fromCol?.title ?? "(sin título)";
          const mainArtist =
            s?.mainArtist ?? fromCol?.mainArtist ?? undefined;
          const collectionName =
            fromCol?.collectionName ?? s?.collectionTitle ?? undefined;
          const effectivePublishedAt =
            fromCol?.effectivePublishedAt ?? s?.publishedAt ?? null;
        
          // 1) Primero: estado por fecha (Programado/Publicado)
          const baseStatus = effectiveStatus(
            { publishedAt: effectivePublishedAt, isPublished: true },
            now,
            "GLOBAL"
          );
        
          // 2) Luego: aplicar geo si ya está publicado
          let finalStatus: EffectiveStatus = baseStatus;
          const hasGeoRestrictions = fromCol?.hasGeoRestrictions ?? false;
          const hasAdminBlock = fromCol?.hasAdminBlock ?? false;
          
          if (hasAdminBlock) {
            finalStatus = "Bloqueado-admin";
          } else if (baseStatus === "Publicado" && hasGeoRestrictions) {
            finalStatus = "No-disponible-región";
          }
          
          if (baseStatus === "Publicado" && hasGeoRestrictions) {
            finalStatus = "No-disponible-región";
          }
          
        
          return {
            id: songId,
            kind: "song",
            title,
            mainArtist,
            collection: collectionName,
            publishedAt: effectivePublishedAt,
            effectiveStatus: finalStatus,
          };
        });
  
        // Playlists igual que antes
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
  
        // Colecciones igual que antes
        const collectionRows: CatalogRow[] = collections.map((c: Collection) => ({
          id: c.id,
          kind: "collection",
          title: c.name,
          mainArtist: c.artistName ?? undefined,
          collection: undefined,
          publishedAt: c.releaseDate ?? null,
          effectiveStatus: collectionEffectiveStatus(c, now),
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
      <BackToAdminButton />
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
          <Select labelId="kind-label" label="Tipo" value={kind} onChange={onChangeKind}>
            <MenuItem value="all">Todos</MenuItem>
            <MenuItem value="song">Canción</MenuItem>
            <MenuItem value="playlist">Playlist</MenuItem>
            <MenuItem value="collection">Colección</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 220 }}>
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
                  : r.kind === "playlist"
                  ? `/admin/catalog/playlists/${r.id}`
                  : `/admin/catalog/collections/${r.id}`;

              return (
                <TableRow key={`${r.kind}-${r.id}`} hover>
                  <TableCell>
                    {r.kind === "song"
                      ? "Canción"
                      : r.kind === "playlist"
                      ? "Playlist"
                      : "Colección"}
                  </TableCell>
                  <TableCell>{highlight(r.title, q)}</TableCell>
                  <TableCell>{highlight(r.mainArtist ?? "—", q)}</TableCell>
                  <TableCell>
                    {r.publishedAt
                      ? new Date(r.publishedAt).toLocaleDateString()
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <EffectiveStatusChip status={r.effectiveStatus} />
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      component={Link}
                      href={href}
                      size="small"
                      variant="outlined"
                    >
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
