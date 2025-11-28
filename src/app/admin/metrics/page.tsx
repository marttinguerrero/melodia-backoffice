// src/app/admin/metrics/page.tsx
"use client";
import BackToAdminButton from "@/app/components/BackToAdminButton";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Modal,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material/Select";
import DownloadIcon from "@mui/icons-material/Download";
import RefreshIcon from "@mui/icons-material/Refresh";
import {
  fetchOverview,
  fetchDetail,
  toCSV,
  type Period,
  type DetailResponse,
  type OverviewForUI,
} from "@/lib/metricsApi";

/* ---- Sparkline responsivo (solo UI) ---- */
function Sparkline({ values }: { values: number[] }) {
  const height = 48; // más alto
  if (!values || values.length === 0) return <Box sx={{ height }} />;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(1, max - min);

  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * 100; // 0..100 (%)
    const y = height - ((v - min) / range) * height;       // 0..height
    return `${x},${y}`;
  });

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 100 ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="sparkline"
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        points={pts.join(" ")}
      />
    </svg>
  );
}

type MetricKey = "activeUsers" | "newSignups" | "retention";
const ORDER: MetricKey[] = ["activeUsers", "newSignups", "retention"];
const LABELS: Record<MetricKey, string> = {
  activeUsers: "Usuarios activos",
  newSignups: "Nuevos registros",
  retention: "Retención",
};

export default function MetricsDashboardPage() {
  const [period, setPeriod] = useState<Period>("month");
  const [data, setData] = useState<OverviewForUI | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<DetailResponse | null>(null);

  // carga + polling (15s)
  useEffect(() => {
    const load = async () => {
      try {
        setBusy(true);
        setError(null);
        const ov = await fetchOverview(period);
        setData(ov);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error");
      } finally {
        setBusy(false);
      }
    };
    void load();
    const t = window.setInterval(load, 15000);
    return () => window.clearInterval(t);
  }, [period]);

  const handleChange = (e: SelectChangeEvent<string>) => {
    setPeriod(e.target.value as Period);
  };

  const cards = useMemo(() => {
    if (!data) return [];
    return ORDER.map((k) => {
      const s = data[k];              // { value: number, spark: number[] }
      const last = s.spark.at(-1) ?? 0;
      const sum  = s.spark.reduce((a, v) => a + (Number(v) || 0), 0);
  
      return {
        key: k,
        label: LABELS[k],
        value: k === "newSignups" ? sum : last,  // ← suma para Nuevos registros
        spark: s.spark,
      };
    });
  }, [data]);
  async function openDetailModal() {
    setOpen(true);
    try {
      const d = await fetchDetail();
      setDetail(d);
    } catch {
      setDetail(null);
      setError("No se pudo cargar el detalle");
    }
  }

  function exportCSV() {
    if (!data) return;
    const rows = [
      {
        metric: "active_users",
        value:
          typeof data.activeUsers.value === "string"
            ? data.activeUsers.value
            : Number(data.activeUsers.value),
      },
      {
        metric: "new_registrations",
        value:
          typeof data.newSignups.value === "string"
            ? data.newSignups.value
            : Number(data.newSignups.value),
      },
      {
        metric: "retention_rate",
        value: data.retention.value,
      },
    ];
    const csv = toCSV(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `user-metrics_${period}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <Container
      maxWidth={false}
      disableGutters
      sx={{ px: { xs: 2, md: 3 }, py: 4 }}
    >
      <BackToAdminButton />
      {/* Header */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        alignItems={{ xs: "flex-start", md: "center" }}
        justifyContent="space-between"
        sx={{ mb: 2, gap: 1 }}
      >
        <Typography variant="h5">Métricas de usuario</Typography>
        <Stack direction="row" spacing={1}>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel id="period-label">Período</InputLabel>
            <Select<string>
              labelId="period-label"
              label="Período"
              value={period}
              onChange={handleChange}
            >
              <MenuItem value="day">Diario</MenuItem>
              <MenuItem value="week">Semanal</MenuItem>
              <MenuItem value="month">Mensual</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => setPeriod((p) => p)} // fuerza recarga
          >
            Actualizar
          </Button>
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportCSV}>
            Exportar CSV
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Tarjetas APILADAS, grandes, ocupan todo el ancho */}
      <Stack spacing={2}>
        {cards.map((c) => (
          <Card
            key={c.key}
            variant="outlined"
            onClick={openDetailModal}
            sx={{
              width: "100%",
              cursor: "pointer",
              "&:hover": { boxShadow: 2 },
            }}
          >
            <CardHeader
              title={c.label}
              subheader={busy ? "Actualizando…" : "Tiempo real (15s)"}
            />
            <CardContent sx={{ pt: 0 }}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={3}
                sx={{ width: "100%" }}
              >
                <Typography variant="h3" sx={{ minWidth: 200, fontWeight: 600 }}>
                  {c.value}
                </Typography>
                <Box sx={{ flex: 1 }}>
                  <Sparkline values={c.spark} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>

      <Divider sx={{ my: 3 }} />
      {/* Modal de detalle */}
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: 720,
            bgcolor: "background.paper",
            boxShadow: 24,
            borderRadius: 1,
            p: 2,
          }}
        >
          <Typography variant="h6" gutterBottom>
            Detalle — Desgloses
          </Typography>

          {!detail ? (
            <Typography>Sin datos</Typography>
          ) : (
            <Stack spacing={2}>
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Por país
                </Typography>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>País</TableCell>
                      <TableCell align="right">Valor</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(detail.byCountry ?? []).map((b) => (
                      <TableRow key={`c-${b.key}`}>
                        <TableCell>{b.key}</TableCell>
                        <TableCell align="right">{b.value}</TableCell>
                      </TableRow>
                    ))}
                    {(detail.byCountry ?? []).length === 0 && (
                      <TableRow>
                        <TableCell colSpan={2}>Sin datos</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Box>
            </Stack>
          )}

          <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
            <Button onClick={() => setOpen(false)}>Cerrar</Button>
          </Stack>
        </Box>
      </Modal>
    </Container>
  );
}
