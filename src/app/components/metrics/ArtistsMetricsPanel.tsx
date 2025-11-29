"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Button,
  Chip,
  Divider,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadIcon from "@mui/icons-material/Download";
import { KpiCard } from "./KpiCard";
import {
  exportCSV,
  fetchArtistOverview,
  fetchArtistTopMarkets,
  fetchArtistTopPlaylists,
  fetchArtistTopSongs,
  type ArtistOverview,
  type ArtistTopMarket,
  type ArtistTopPlaylist,
  type ArtistTopSong,
} from "@/lib/artistMetricsApi";

type Period = "daily" | "weekly" | "monthly" | "custom";
type SortBy = "plays" | "likes";
type QueryFilters = {
    period: Period;
    country?: string;
    start_date?: string;
    end_date?: string;
  };

  

function fmtDelta(delta: number, pct: number): string {
  const s = delta > 0 ? "+" : "";
  const pctStr = Number.isFinite(pct) ? `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%` : "—";
  return `${s}${delta} (${pctStr})`;
}

export default function ArtistMetricsPanel({ artistId }: { artistId: string }) {
  const [overview, setOverview] = useState<ArtistOverview | null>(null);
  const [topSongs, setTopSongs] = useState<ArtistTopSong[]>([]);
  const [topMarkets, setTopMarkets] = useState<ArtistTopMarket[]>([]);
  const [topPlaylists, setTopPlaylists] = useState<ArtistTopPlaylist[]>([]);

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // CA2 filtros - backend los llama period/country/start_date/end_date
  
  const [period, setPeriod] = useState<Period>("monthly");
    const [sortBy, setSortBy] = useState<SortBy>("plays");
  const [country, setCountry] = useState<string>(""); // ISO2 opcional
  const [startDate, setStartDate] = useState<string>(""); // ISO, requerido si custom
  const [endDate, setEndDate] = useState<string>("");     // ISO, requerido si custom

  const filters = useMemo((): QueryFilters => {
    const f: QueryFilters = { period };
  
    const c = country.trim();
    if (c) f.country = c.toUpperCase();
  
    if (period === "custom") {
      const sd = startDate.trim();
      const ed = endDate.trim();
      if (sd) f.start_date = sd;
      if (ed) f.end_date = ed;
    }
  
    return f;
  }, [period, country, startDate, endDate]);

  const load = async () => {
    try {
      setBusy(true);
      setErr(null);

      // Si es custom, validación simple (backend también valida)
      if (filters.period === "custom" && (!filters.start_date || !filters.end_date)) {
        throw new Error("Para período custom, completá start_date y end_date (ISO).");
      }

      const [o, s, m, p] = await Promise.all([
        fetchArtistOverview(artistId, filters),
        fetchArtistTopSongs(artistId, { limit: 10, sort_by: sortBy, ...filters }),
        fetchArtistTopMarkets(artistId, { limit: 10, ...filters }),
        fetchArtistTopPlaylists(artistId, { limit: 10 }),
      ]);

      setOverview(o);
      setTopSongs(s);
      setTopMarkets(m);
      setTopPlaylists(p);
      setLastUpdated(new Date());
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  };

  // CA4: refresh razonable (diario sería ok, pero vos ya venís con polling)
  useEffect(() => {
    void load();
    const t = window.setInterval(load, 60000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistId, filters.period, filters.country, filters.start_date, filters.end_date, sortBy]);

  const subtitle = lastUpdated
    ? `Última actualización: ${lastUpdated.toLocaleString()}`
    : busy
      ? "Actualizando…"
      : "—";

  const exportTopSongs = () => {
    exportCSV(
      `artist-top-songs_${artistId}.csv`,
      topSongs.map((x) => ({
        artistId,
        period: filters.period,
        country: filters.country ?? "",
        start_date: filters.start_date ?? "",
        end_date: filters.end_date ?? "",
        sort_by: sortBy,
        songId: x.songId,
        title: x.title,
        plays: x.plays,
        likes: x.likes,
      }))
    );
  };

  const exportTopMarkets = () => {
    exportCSV(
      `artist-top-markets_${artistId}.csv`,
      topMarkets.map((x) => ({
        artistId,
        period: filters.period,
        start_date: filters.start_date ?? "",
        end_date: filters.end_date ?? "",
        country: x.country,
        plays: x.plays,
        listeners: x.listeners,
      }))
    );
  };

  const exportTopPlaylists = () => {
    exportCSV(
      `artist-top-playlists_${artistId}.csv`,
      topPlaylists.map((x) => ({
        artistId,
        playlistId: x.playlistId,
        name: x.name,
        songCount: x.songCount,
        isPublished: x.isPublished,
        userId: x.userId ?? "",
      }))
    );
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} alignItems="center">
        <Chip label={busy ? "Actualizando…" : "Auto 60s"} size="small" />
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={load}>
          Actualizar
        </Button>
      </Stack>

      {err && <Alert severity="error">{err}</Alert>}

      {/* CA2 filtros */}
      <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
        <TextField
          label="Período"
          select
          size="small"
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
          sx={{ width: 200 }}
        >
          <MenuItem value="daily">Diario</MenuItem>
          <MenuItem value="weekly">Semanal</MenuItem>
          <MenuItem value="monthly">Mensual</MenuItem>
          <MenuItem value="custom">Custom</MenuItem>
        </TextField>

        <TextField
          label="País (ISO2) opcional"
          size="small"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          placeholder="AR, US…"
          sx={{ width: 220 }}
        />

        <TextField
          label="Orden Top canciones"
          select
          size="small"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortBy)}
          sx={{ width: 220 }}
        >
          <MenuItem value="plays">Por reproducciones</MenuItem>
          <MenuItem value="likes">Por likes</MenuItem>
        </TextField>
      </Stack>

      {period === "custom" && (
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <TextField
            label="start_date (ISO)"
            size="small"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            placeholder="2025-11-01T00:00:00Z"
            fullWidth
          />
          <TextField
            label="end_date (ISO)"
            size="small"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            placeholder="2025-11-30T23:59:59Z"
            fullWidth
          />
        </Stack>
      )}

      <Divider />

      {/* CA1 KPIs */}
      <Typography variant="subtitle1">KPIs</Typography>

      <KpiCard
        title={`Oyentes del período · ${overview ? fmtDelta(overview.monthlyListeners.delta, overview.monthlyListeners.percentChange) : "—"}`}
        value={overview?.monthlyListeners.value ?? 0}
        subtitle={subtitle}
      />
      <KpiCard
        title={`Reproducciones · ${overview ? fmtDelta(overview.plays.delta, overview.plays.percentChange) : "—"}`}
        value={overview?.plays.value ?? 0}
        subtitle={subtitle}
      />
      <KpiCard
        title={`Guardados (likes) · ${overview ? fmtDelta(overview.saves.delta, overview.saves.percentChange) : "—"}`}
        value={overview?.saves.value ?? 0}
        subtitle={subtitle}
      />
      <KpiCard
        title={`Compartidos · ${overview ? fmtDelta(overview.shares.delta, overview.shares.percentChange) : "—"}`}
        value={overview?.shares.value ?? 0}
        subtitle={subtitle}
      />

      {/* Followers: tu backend aún no lo entrega; lo dejo visible si aparece */}
      {overview?.followers && (
        <KpiCard
          title={`Seguidores · ${fmtDelta(overview.followers.delta, overview.followers.percentChange)}`}
          value={overview.followers.value}
          subtitle={subtitle}
        />
      )}

      <Divider />

      {/* CA3 Top canciones + CA5 export */}
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="subtitle1">Top canciones</Typography>
        <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportTopSongs} disabled={!topSongs.length}>
          Exportar CSV
        </Button>
      </Stack>

      {topSongs.length === 0 ? (
        <Typography color="text.secondary">Sin datos.</Typography>
      ) : (
        <Table size="small">
          <TableBody>
            {topSongs.map((s) => (
              <TableRow key={s.songId} hover>
                <TableCell>
                  <Link href={`/admin/catalog/songs/${s.songId}`}>{s.title}</Link>
                </TableCell>
                <TableCell width={140} align="right">Plays: {s.plays}</TableCell>
                <TableCell width={140} align="right">Likes: {s.likes}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Divider />

      {/* Top mercados (click aplica filtro país) */}
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="subtitle1">Top mercados</Typography>
        <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportTopMarkets} disabled={!topMarkets.length}>
          Exportar CSV
        </Button>
      </Stack>

      {topMarkets.length === 0 ? (
        <Typography color="text.secondary">Sin datos.</Typography>
      ) : (
        <Table size="small">
          <TableBody>
            {topMarkets.map((m) => (
              <TableRow
                key={m.country}
                hover
                onClick={() => setCountry(m.country)}
                style={{ cursor: "pointer" }}
              >
                <TableCell>{m.country}</TableCell>
                <TableCell width={160} align="right">Plays: {m.plays}</TableCell>
                <TableCell width={160} align="right">Oyentes: {m.listeners}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Divider />

      {/* Top playlists */}
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="subtitle1">Top playlists</Typography>
        <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportTopPlaylists} disabled={!topPlaylists.length}>
          Exportar CSV
        </Button>
      </Stack>

      {topPlaylists.length === 0 ? (
        <Typography color="text.secondary">Sin datos.</Typography>
      ) : (
        <Table size="small">
          <TableBody>
            {topPlaylists.map((p) => (
              <TableRow key={p.playlistId} hover>
                <TableCell>
                  <Link href={`/admin/catalog/playlists/${p.playlistId}`}>{p.name}</Link>
                </TableCell>
                <TableCell width={160} align="right">Canciones: {p.songCount}</TableCell>
                <TableCell width={160} align="right">{p.isPublished ? "Publicada" : "Borrador"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Stack>
  );
}
