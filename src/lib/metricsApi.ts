// src/lib/metricsApi.ts
import { http } from "./goApi";

export type Period = "day" | "week" | "month";

/** Mapeo UI → backend */
const PERIOD_MAP: Record<Period, "daily" | "weekly" | "monthly"> = {
  day: "daily",
  week: "weekly",
  month: "monthly",
};

/** Respuesta cruda de tu endpoint Go /backoffice/metrics/overview */
export type OverviewRaw = {
  period: string;              // "daily" | "weekly" | "monthly"
  total_users: number;
  active_users: number;
  new_registrations: number;
  retention_rate: number;      // %
  blocked_users: number;
  artist_count: number;
  listener_count: number;
};

/** Respuesta cruda de /backoffice/metrics/details */
export type MetricsDetailRaw = {
  total_users: number;
  by_country: Array<{ country: string; count: number }>;
  by_occupation: Array<{ occupation: string; count: number }>;
  by_status: Record<string, number>;
  by_user_type: Record<string, number>;
  registration_trend: Array<{ date: string; count: number }>; // serie por bucket
};

/** Lo que usa la UI de cards para mostrar sparkline y valor */
export type CardSeries = {
  label: string;
  value: number | string;
  spark: number[];
};

export type OverviewForUI = {
  activeUsers: CardSeries;
  newSignups: CardSeries;
  retention: CardSeries;
};

/** Normalizo Overview + Details para las cards */
export async function fetchOverview(period: Period): Promise<OverviewForUI> {
  const q = PERIOD_MAP[period];

  // 1) Agregados (número grande de cada card)
  const ov = await http<OverviewRaw>(`/backoffice/metrics/overview?period=${q}`);

  // 2) Serie para el sparkline de "Nuevos registros"
  //    Pedimos details con el mismo período para que cambie realmente al conmutar
  let trend: number[] = [];
  try {
    const det = await http<MetricsDetailRaw>(`/backoffice/metrics/details?period=${q}`);
    trend = (det.registration_trend ?? []).map((p) => p.count);
  } catch {
    trend = [];
  }

  // Por ahora, activeUsers y retention no tienen serie en el backend → spark “plano”
  const flat = (v: number, n = 12) => Array.from({ length: n }, () => v);

  return {
    activeUsers: {
      label: "Usuarios activos",
      value: ov.active_users,
      spark: flat(ov.active_users),
    },
    newSignups: {
      label: "Nuevos registros",
      value: ov.new_registrations,
      spark: trend.length > 0 ? trend : flat(ov.new_registrations),
    },
    retention: {
      label: "Retención",
      value: Number(ov.retention_rate.toFixed(1)) + "%", // ej: 95.5%
      spark: flat(Number(ov.retention_rate.toFixed(1))),
    },
  };
}

/** Detalle normalizado solo con país (podés expandir si querés mostrar más) */
export type DetailResponse = {
  byCountry: Array<{ key: string; value: number }>;
};

export async function fetchDetail(period: Period = "month"): Promise<DetailResponse> {
  const q = PERIOD_MAP[period];
  const d = await http<MetricsDetailRaw>(`/backoffice/metrics/details?period=${q}`);
  return {
    byCountry: (d.by_country ?? []).map((x) => ({ key: x.country, value: x.count })),
  };
}

/** CSV helper */
export function toCSV(rows: Array<Record<string, string | number>>): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h] ?? "")).join(",")),
  ];
  return lines.join("\n");
}
