"use client";

import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Chip, Stack } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadIcon from "@mui/icons-material/Download";
import { fetchSongMetrics, toCSV, type SongMetrics } from "@/lib/contentMetricsApi";
import { KpiCard } from "./KpiCard";

export default function SongMetricsPanel({ songId }: { songId: string }) {
  const [data, setData] = useState<SongMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // historial (mini “trend” desde polling)
  const [hist, setHist] = useState<{ plays: number[]; likes: number[]; shares: number[] }>({
    plays: [],
    likes: [],
    shares: [],
  });

  const load = async () => {
    try {
      setBusy(true);
      setError(null);
      const m = await fetchSongMetrics(songId);
      setData(m);
      setLastUpdated(new Date());
      setHist((h) => ({
        plays: [...h.plays, m.plays].slice(-20),
        likes: [...h.likes, m.likes].slice(-20),
        shares: [...h.shares, m.shares].slice(-20),
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  };

  // CA3: actualización razonable (poll cada 15s)
  useEffect(() => {
    void load();
    const t = window.setInterval(load, 15000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId]);

  const subtitle = useMemo(() => {
    if (!lastUpdated) return busy ? "Actualizando…" : "—";
    return `Última actualización: ${lastUpdated.toLocaleString()}`;
  }, [lastUpdated, busy]);

  const exportCSV = () => {
    if (!data) return;
    const csv = toCSV([
      { entity: "song", songId, metric: "plays", value: data.plays },
      { entity: "song", songId, metric: "likes", value: data.likes },
      { entity: "song", songId, metric: "shares", value: data.shares },
      { entity: "song", songId, metric: "updated_at", value: lastUpdated?.toISOString() ?? "" },
    ]);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `song-metrics_${songId}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} alignItems="center">
        <Chip label={busy ? "Actualizando…" : "Polling 15s"} size="small" />
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={load}>Actualizar</Button>
        <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportCSV} disabled={!data}>
          Exportar CSV
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <KpiCard title="Reproducciones" value={data?.plays ?? 0} subtitle={subtitle} spark={hist.plays} />
      <KpiCard title="Me gusta" value={data?.likes ?? 0} subtitle={subtitle} spark={hist.likes} />
      <KpiCard title="Compartidos" value={data?.shares ?? 0} subtitle={subtitle} spark={hist.shares} />
    </Stack>
  );
}
