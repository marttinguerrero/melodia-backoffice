"use client";

import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Chip, Stack } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadIcon from "@mui/icons-material/Download";
import { fetchCollectionMetrics, toCSV, type CollectionMetrics } from "@/lib/contentMetricsApi";
import { KpiCard } from "./KpiCard";

export default function CollectionMetricsPanel({ collectionId }: { collectionId: string }) {
  const [data, setData] = useState<CollectionMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [hist, setHist] = useState<{ plays: number[]; likes: number[]; shares: number[] }>({
    plays: [],
    likes: [],
    shares: [],
  });

  const load = async () => {
    try {
      setBusy(true);
      setError(null);
      const m = await fetchCollectionMetrics(collectionId);
      setData(m);
      setLastUpdated(new Date());
      setHist((h) => ({
        plays: [...h.plays, m.totalPlays].slice(-20),
        likes: [...h.likes, m.likes].slice(-20),
        shares: [...h.shares, m.shares].slice(-20),
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  };

  // CA3: polling 15s
  useEffect(() => {
    void load();
    const t = window.setInterval(load, 15000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionId]);

  const subtitle = useMemo(() => {
    if (!lastUpdated) return busy ? "Actualizando…" : "—";
    return `Última actualización: ${lastUpdated.toLocaleString()}`;
  }, [lastUpdated, busy]);

  const exportCSV = () => {
    if (!data) return;
    const csv = toCSV([
      { entity: "collection", collectionId, metric: "totalPlays", value: data.totalPlays },
      { entity: "collection", collectionId, metric: "likes", value: data.likes },
      { entity: "collection", collectionId, metric: "shares", value: data.shares },
      { entity: "collection", collectionId, metric: "updated_at", value: lastUpdated?.toISOString() ?? "" },
    ]);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `collection-metrics_${collectionId}.csv`;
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

      <KpiCard title="Reproducciones (total del álbum)" value={data?.totalPlays ?? 0} subtitle={subtitle} spark={hist.plays} />
      <KpiCard title="Me gusta (suma de canciones)" value={data?.likes ?? 0} subtitle={subtitle} spark={hist.likes} />
      <KpiCard title="Compartidos (álbum)" value={data?.shares ?? 0} subtitle={subtitle} spark={hist.shares} />
    </Stack>
  );
}
