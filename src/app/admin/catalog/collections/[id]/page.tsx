"use client";
import CollectionMetricsPanel from "@/app/components/metrics/CollectionMetricsPanel";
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
  Tabs,
  Tab,
  Autocomplete,
  TextField,
  MenuItem,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";

import EffectiveStatusChip from "@/app/components/EffectiveStatusChip";
import {
  fetchPlaylists,
  setCollectionAdminBlock,
  fetchCollection,
  updateCollectionGeo,
  updateCollectionPublicationWindow,
  type Playlist,
  type Collection,
  type EffectiveStatus,
} from "@/lib/contentApi";

/* ---------- Países (clonado del backend) ---------- */

type CountryOption = { code: string; name: string };

type AdminBlockScope = "global" | "regions";

type AdminBlockFormState = {
  reasonCode: string;
  scope: AdminBlockScope;
  regions: string[];
};

const COUNTRY_LIST: CountryOption[] = [
  { code: "DE", name: "Alemania" },
  { code: "SA", name: "Arabia Saudita" },
  { code: "AR", name: "Argentina" },
  { code: "AU", name: "Australia" },
  { code: "AT", name: "Austria" },
  { code: "BE", name: "Bélgica" },
  { code: "BO", name: "Bolivia" },
  { code: "BR", name: "Brasil" },
  { code: "CA", name: "Canada" },
  { code: "CL", name: "Chile" },
  { code: "CN", name: "China" },
  { code: "CO", name: "Colombia" },
  { code: "KR", name: "Corea del Sur" },
  { code: "DK", name: "Dinamarca" },
  { code: "EC", name: "Ecuador" },
  { code: "EG", name: "Egipto" },
  { code: "AE", name: "Emiratos Árabes Unidos" },
  { code: "ES", name: "España" },
  { code: "US", name: "Estados Unidos" },
  { code: "PH", name: "Filipinas" },
  { code: "FI", name: "Finlandia" },
  { code: "FR", name: "Francia" },
  { code: "GR", name: "Grecia" },
  { code: "IN", name: "India" },
  { code: "ID", name: "Indonesia" },
  { code: "IL", name: "Israel" },
  { code: "IT", name: "Italia" },
  { code: "JP", name: "Japón" },
  { code: "KE", name: "Kenia" },
  { code: "MY", name: "Malasia" },
  { code: "MX", name: "Mexico" },
  { code: "NG", name: "Nigeria" },
  { code: "NO", name: "Noruega" },
  { code: "NZ", name: "Nueva Zelanda" },
  { code: "NL", name: "Países Bajos" },
  { code: "PA", name: "Panama" },
  { code: "PY", name: "Paraguay" },
  { code: "PE", name: "Peru" },
  { code: "PL", name: "Polonia" },
  { code: "PT", name: "Portugal" },
  { code: "GB", name: "Reino Unido" },
  { code: "SG", name: "Singapur" },
  { code: "ZA", name: "Sudáfrica" },
  { code: "SE", name: "Suecia" },
  { code: "CH", name: "Suiza" },
  { code: "TH", name: "Tailandia" },
  { code: "TR", name: "Turquía" },
  { code: "UY", name: "Uruguay" },
  { code: "VE", name: "Venezuela" },
  { code: "VN", name: "Vietnam" },
];

const ALL_COUNTRY_CODES = COUNTRY_LIST.map((c) => c.code);

const DEFAULT_ADMIN_BLOCK_FORM: AdminBlockFormState = {
  reasonCode: "",
  scope: "global",
  regions: [],
};

/* ---------- Utilidades ---------- */

function toMMSS(d?: string | number) {
  if (d === undefined || d === null) return "—";

  if (typeof d === "string") {
    const ok = /^\d{1,2}:\d{2}$/.test(d.trim());
    return ok ? d : "—";
  }

  const n = Number(d);
  if (!Number.isFinite(n) || n <= 0) return "—";

  const secs = n > 1000 ? Math.round(n / 1000) : Math.round(n);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function unique<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

function parseIsoToDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function dateToIsoOrNull(d: Date | null): string | null {
  if (!d) return null;
  return d.toISOString();
}

function formatDateTimeHuman(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("es-AR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Cálculo de estado efectivo usando:
 * - ventana local (releaseAt, noDispFrom, noDispTo)
 * - países bloqueados
 *
 * Priorizamos:
 * 1) Bloqueado-admin
 * 2) No-disponible-región
 * 3) Programado
 * 4) Publicado
 */
function computeCollectionStatusFromWindow(
  col: Collection,
  blockedCountries: string[],
  now: Date
): EffectiveStatus {
  // ✅ bloqueo admin siempre gana (adminBlocked viene normalizado)
  if (col.adminBlocked) return "Bloqueado-admin";

  const nowTs = now.getTime();

  const relTs = col.releaseDate ? Date.parse(col.releaseDate) : NaN;
  const fromTs = col.noDisponibleDesde ? Date.parse(col.noDisponibleDesde) : NaN;
  const toTs = col.noDisponibleHasta ? Date.parse(col.noDisponibleHasta) : NaN;

  const hasRel = !Number.isNaN(relTs);
  const hasFrom = !Number.isNaN(fromTs);
  const hasTo = !Number.isNaN(toTs);

  if (blockedCountries.length > 0) return "No-disponible-región";

  if (hasFrom && hasTo && nowTs >= fromTs && nowTs <= toTs) {
    return "No-disponible-región";
  }

  if (hasRel && relTs > nowTs) return "Programado";

  return "Publicado";
}

/* ---------- Página ---------- */

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [col, setCol] = useState<Collection | null>(null);
  const [tab, setTab] = useState<number>(1); // arrancamos en "Disponibilidad"
  const [error, setError] = useState<string | null>(null);

  // Form AdminBlock (solo para crear/editar antes de bloquear)
  const [adminBlock, setAdminBlock] = useState<AdminBlockFormState>(
    DEFAULT_ADMIN_BLOCK_FORM
  );

  // Para CA4 (Apariciones)
  const [playlists, setPlaylists] = useState<
    { pl: Playlist; includedCount: number }[]
  >([]);

  // Estado local de la ventana
  const [releaseAt, setReleaseAt] = useState<Date | null>(null);
  const [noDispFrom, setNoDispFrom] = useState<Date | null>(null);
  const [noDispTo, setNoDispTo] = useState<Date | null>(null);
  const [savingWindow, setSavingWindow] = useState(false);
  const [windowSuccess, setWindowSuccess] = useState<string | null>(null);
  const [windowError, setWindowError] = useState<string | null>(null);

  // Estado local de países bloqueados
  const [blockedCountries, setBlockedCountries] = useState<string[]>([]);
  const [savingCountries, setSavingCountries] = useState(false);
  const [countriesSuccess, setCountriesSuccess] = useState<string | null>(null);
  const [countriesError, setCountriesError] = useState<string | null>(null);

  // ✅ Derivados (NO declarar const dentro de JSX)
  const isAdminBlocked = Boolean(col?.adminBlocked);
  const currentAdminBlock = col?.adminBlock ?? null;

  useEffect(() => {
    async function load() {
      setError(null);
      setWindowSuccess(null);
      setCountriesSuccess(null);
      try {
        const data = await fetchCollection(id);

        setCol(data);

        // Form: si existe adminBlock, prefill. Si no, defaults.
        setAdminBlock(
          data.adminBlock
            ? {
                reasonCode: data.adminBlock.reasonCode ?? "",
                scope: data.adminBlock.scope === "regions" ? "regions" : "global",
                regions: Array.isArray(data.adminBlock.regions)
                  ? data.adminBlock.regions
                  : [],
              }
            : DEFAULT_ADMIN_BLOCK_FORM
        );

        // inicializamos los pickers con lo que venga del backend
        setReleaseAt(parseIsoToDate(data.releaseDate ?? null));
        setNoDispFrom(parseIsoToDate(data.noDisponibleDesde ?? null));
        setNoDispTo(parseIsoToDate(data.noDisponibleHasta ?? null));

        // Países bloqueados: complemento de availableCountries (si viene del backend)
        const available = data.availableCountries;
        if (Array.isArray(available) && available.length > 0) {
          const blocked = ALL_COUNTRY_CODES.filter(
            (code) => !available.includes(code)
          );
          setBlockedCountries(blocked);
        } else {
          // si no hay nada configurado, asumimos disponible en todos → sin bloqueos
          setBlockedCountries([]);
        }

        // playlists (Apariciones): públicas que contengan ≥1 canción de la colección
        const pls = await fetchPlaylists();
        const songIds = unique((data.songs ?? []).map((s) => String(s.id)));
        const matches = pls
          .filter((p) => p.isPublished)
          .map((p) => {
            const ids = (Array.isArray(p.songs) ? p.songs : [])
              .map((ref) =>
                typeof ref === "string"
                  ? ref
                  : (ref.songId ?? ref._id ?? ref.id) ?? ""
              )
              .map((v) => String(v));
            const included = ids.filter((sid) => songIds.includes(sid)).length;
            return { pl: p, includedCount: included };
          })
          .filter((x) => x.includedCount > 0)
          .sort((a, b) => b.includedCount - a.includedCount);
        setPlaylists(matches);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error");
      }
    }
    load();
  }, [id]);

  const status: EffectiveStatus = useMemo(() => {
    if (!col) return "Programado";

    const now = new Date();

    // Armamos una "colección virtual" que mezcla lo que vino del backend
    // con lo que tenés en los pickers (sin guardar todavía).
    const virtualCollection: Collection = {
      ...col,
      releaseDate: dateToIsoOrNull(releaseAt) ?? col.releaseDate ?? null,
      noDisponibleDesde:
        dateToIsoOrNull(noDispFrom) ?? col.noDisponibleDesde ?? null,
      noDisponibleHasta:
        dateToIsoOrNull(noDispTo) ?? col.noDisponibleHasta ?? null,
      effectiveStatus: undefined,
    };

    return computeCollectionStatusFromWindow(
      virtualCollection,
      blockedCountries,
      now
    );
  }, [col, releaseAt, noDispFrom, noDispTo, blockedCountries]);

  async function handleSaveWindow() {
    if (!col) return;
    setSavingWindow(true);
    setWindowError(null);
    setWindowSuccess(null);

    try {
      const updated = await updateCollectionPublicationWindow(col.id, {
        releaseDate: dateToIsoOrNull(releaseAt),
        noDisponibleDesde: dateToIsoOrNull(noDispFrom),
        noDisponibleHasta: dateToIsoOrNull(noDispTo),
      });

      setCol(updated);
      setReleaseAt(parseIsoToDate(updated.releaseDate ?? null));
      setNoDispFrom(parseIsoToDate(updated.noDisponibleDesde ?? null));
      setNoDispTo(parseIsoToDate(updated.noDisponibleHasta ?? null));

      setWindowSuccess("Ventana de publicación actualizada.");
    } catch (err: unknown) {
      setWindowError(
        err instanceof Error ? err.message : "No se pudo guardar la ventana."
      );
    } finally {
      setSavingWindow(false);
    }
  }

  async function handleSaveCountries() {
    if (!col) return;
    setSavingCountries(true);
    setCountriesError(null);
    setCountriesSuccess(null);

    try {
      const updated = await updateCollectionGeo(col.id, {
        notAvailableInCountries: blockedCountries,
      });

      setCol(updated);

      const available = updated.availableCountries;
      if (Array.isArray(available) && available.length > 0) {
        const blocked = ALL_COUNTRY_CODES.filter(
          (code) => !available.includes(code)
        );
        setBlockedCountries(blocked);
      } else {
        setBlockedCountries([]);
      }

      setCountriesSuccess("Restricciones por país actualizadas.");
    } catch (err: unknown) {
      setCountriesError(
        err instanceof Error
          ? err.message
          : "No se pudieron guardar las restricciones por país."
      );
    } finally {
      setSavingCountries(false);
    }
  }

  const blockedCountryOptions = useMemo(
    () => COUNTRY_LIST.filter((c) => blockedCountries.includes(c.code)),
    [blockedCountries]
  );

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      {/* Header + volver */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <Button
          onClick={() => router.push("/admin/catalog")}
          startIcon={<ArrowBackIcon />}
        >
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
          {/* Encabezado corto */}
          <Box sx={{ mb: 2, display: "flex", gap: 2, alignItems: "flex-start" }}>
            {/* Cover si existe */}
            <Box
              sx={{
                width: 160,
                height: 160,
                bgcolor: "grey.100",
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {col.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={col.coverUrl}
                  alt={col.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : null}
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h6" noWrap>
                {col.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {col.artistName ?? "—"}
              </Typography>
              <Stack
                direction="row"
                spacing={2}
                sx={{ mt: 1 }}
                alignItems="center"
              >
                <Typography variant="body2">
                  Tipo: {col.type ? col.type : "—"}
                </Typography>
                <Typography variant="body2">
                  Publicado: {formatDateTimeHuman(col.releaseDate ?? null)}
                </Typography>
                <EffectiveStatusChip status={status} />
              </Stack>
            </Box>
          </Box>

          {/* Pestañas */}
          <Tabs
            value={tab}
            onChange={(_e, value: number) => setTab(value)}
            sx={{ mb: 2 }}
          >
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
                        <TableRow key={`${s.id}-${i}`} hover>
                          <TableCell width={50}>
                            {(s.order ?? i) + 1}
                          </TableCell>
                          <TableCell>
                            <Button
                              component={Link}
                              href={`/admin/catalog/songs/${s.id}`}
                              size="small"
                            >
                              {s.title}
                            </Button>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ ml: 1 }}
                            >
                              {s.artist ?? "—"}
                            </Typography>
                          </TableCell>
                          <TableCell width={100} align="right">
                            {toMMSS(
                              s.duration as string | number | undefined
                            )}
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
            </Box>
          )}

          {/* Disponibilidad / Ventana + Países */}
          {tab === 1 && (
            <LocalizationProvider dateAdapter={AdapterDateFns}>
              <Box>
                <Typography variant="subtitle1" gutterBottom>
                  Estado efectivo
                </Typography>
                <Stack
                  direction="row"
                  spacing={2}
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <EffectiveStatusChip status={status} />
                  <Typography variant="body2" color="text.secondary">
                    Release actual:{" "}
                    {formatDateTimeHuman(col.releaseDate ?? null)}
                  </Typography>
                </Stack>

                <Typography variant="subtitle1" gutterBottom>
                  Ventana de publicación
                </Typography>

                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={2}
                  sx={{ mb: 2 }}
                >
                  <Box sx={{ flex: 1 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mb: 0.5 }}
                    >
                      Disponible a partir del día
                    </Typography>
                    <DateTimePicker
                      value={releaseAt}
                      onChange={(value: Date | null) => setReleaseAt(value)}
                      slotProps={{
                        textField: { fullWidth: true, size: "small" },
                      }}
                    />
                  </Box>
                </Stack>

                {windowSuccess && (
                  <Alert
                    severity="success"
                    sx={{ mb: 2 }}
                    onClose={() => setWindowSuccess(null)}
                  >
                    {windowSuccess}
                  </Alert>
                )}

                {windowError && (
                  <Alert
                    severity="error"
                    sx={{ mb: 2 }}
                    onClose={() => setWindowError(null)}
                  >
                    {windowError}
                  </Alert>
                )}

                <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 3 }}>
                  <Button
                    variant="contained"
                    onClick={handleSaveWindow}
                    disabled={savingWindow}
                  >
                    Guardar ventana
                  </Button>
                </Box>

                <Divider sx={{ my: 2 }} />

                <Typography variant="subtitle1" gutterBottom>
                  Disponibilidad por país
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Por defecto la colección está disponible en todos los países.
                  Seleccioná los países donde{" "}
                  <strong>NO estará disponible</strong>.
                </Typography>

                <Autocomplete
                  multiple
                  options={COUNTRY_LIST}
                  getOptionLabel={(option) =>
                    `${option.name} (${option.code})`
                  }
                  value={blockedCountryOptions}
                  onChange={(_e, value) => {
                    setBlockedCountries(value.map((v) => v.code));
                    setCountriesSuccess(null);
                    setCountriesError(null);
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Países"
                      placeholder="Seleccionar países"
                      size="small"
                    />
                  )}
                  sx={{ mb: 2, maxWidth: 500 }}
                />

                {countriesSuccess && (
                  <Alert
                    severity="success"
                    sx={{ mb: 2 }}
                    onClose={() => setCountriesSuccess(null)}
                  >
                    {countriesSuccess}
                  </Alert>
                )}

                {countriesError && (
                  <Alert
                    severity="error"
                    sx={{ mb: 2 }}
                    onClose={() => setCountriesError(null)}
                  >
                    {countriesError}
                  </Alert>
                )}

                <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                  <Button
                    variant="contained"
                    onClick={handleSaveCountries}
                    disabled={savingCountries}
                  >
                    Guardar países
                  </Button>
                </Box>
              </Box>
            </LocalizationProvider>
          )}

          {/* Apariciones */}
          {tab === 2 && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Playlists que incluyen canciones de esta colección
              </Typography>
              {playlists.length === 0 ? (
                <Typography>No aparece en playlists públicas.</Typography>
              ) : (
                <Table size="small">
                  <TableBody>
                    {playlists.map(({ pl, includedCount }) => (
                      <TableRow key={pl.id} hover>
                        <TableCell>
                          <Button
                            component={Link}
                            href={`/admin/catalog/playlists/${pl.id}`}
                            size="small"
                          >
                            {pl.title}
                          </Button>
                        </TableCell>
                        <TableCell width={180}>
                          Owner: {pl.ownerName ?? pl.ownerId ?? "—"}
                        </TableCell>
                        <TableCell width={140} align="right">
                          {includedCount} de{" "}
                          {Array.isArray(pl.songs) ? pl.songs.length : 0}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Box>
          )}

          {/* Auditoría */}
          {tab === 3 && col && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Bloqueo administrador
              </Typography>

              {isAdminBlocked ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  Esta colección está <strong>bloqueada</strong>.
                  {" "}
                  Motivo:{" "}
                  <strong>{currentAdminBlock?.reasonCode ?? "—"}</strong>.{" "}
                  Alcance:{" "}
                  <strong>
                    {currentAdminBlock?.scope === "regions"
                      ? `Regiones (${(currentAdminBlock.regions ?? []).length})`
                      : "Global"}
                  </strong>
                  {!currentAdminBlock ? " (legacy)" : null}
                </Alert>
              ) : (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Esta colección no está bloqueada.
                </Alert>
              )}

              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                sx={{ mb: 2 }}
              >
                <TextField
                  label="Reason code"
                  placeholder="Ej: RIGHTS_ISSUE, DMCA, QA_BLOCK..."
                  size="small"
                  fullWidth
                  value={adminBlock.reasonCode}
                  onChange={(e) => {
                    setAdminBlock((prev) => ({
                      ...prev,
                      reasonCode: e.target.value,
                    }));
                    setError(null);
                  }}
                  disabled={isAdminBlocked}
                />

                <TextField
                  label="Scope"
                  size="small"
                  select
                  fullWidth
                  value={adminBlock.scope}
                  onChange={(e) => {
                    const scope = e.target.value as AdminBlockScope;
                    setAdminBlock((prev) => ({
                      ...prev,
                      scope,
                      regions: scope === "regions" ? prev.regions : [],
                    }));
                    setError(null);
                  }}
                  disabled={isAdminBlocked}
                >
                  <MenuItem value="global">global</MenuItem>
                  <MenuItem value="regions">regions</MenuItem>
                </TextField>
              </Stack>

              {adminBlock.scope === "regions" && !isAdminBlocked && (
                <Autocomplete
                  multiple
                  options={COUNTRY_LIST}
                  getOptionLabel={(option) => `${option.name} (${option.code})`}
                  value={COUNTRY_LIST.filter((c) =>
                    adminBlock.regions.includes(c.code)
                  )}
                  onChange={(_e, value) => {
                    setAdminBlock((prev) => ({
                      ...prev,
                      regions: value.map((v) => v.code),
                    }));
                    setError(null);
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Regiones (countries)"
                      placeholder="Seleccionar países"
                      size="small"
                    />
                  )}
                  sx={{ mb: 2, maxWidth: 600 }}
                />
              )}

              <Stack direction="row" spacing={2}>
                {isAdminBlocked ? (
                  <Button
                    variant="contained"
                    color="error"
                    onClick={async () => {
                      try {
                        setError(null);

                        await setCollectionAdminBlock(col.id, { blocked: false });

                        // refrescar del backend (fuente de verdad)
                        const fresh = await fetchCollection(col.id);
                        setCol(fresh);

                        // form: traer lo real o defaults
                        setAdminBlock(
                          fresh.adminBlock
                            ? {
                                reasonCode: fresh.adminBlock.reasonCode ?? "",
                                scope:
                                  fresh.adminBlock.scope === "regions"
                                    ? "regions"
                                    : "global",
                                regions: Array.isArray(fresh.adminBlock.regions)
                                  ? fresh.adminBlock.regions
                                  : [],
                              }
                            : DEFAULT_ADMIN_BLOCK_FORM
                        );
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Error");
                      }
                    }}
                  >
                    Desbloquear
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    color="error"
                    onClick={async () => {
                      try {
                        setError(null);

                        const reasonCode = (adminBlock.reasonCode ?? "").trim();
                        if (!reasonCode) {
                          setError("reasonCode es obligatorio para bloquear.");
                          return;
                        }
                        if (
                          adminBlock.scope === "regions" &&
                          adminBlock.regions.length === 0
                        ) {
                          setError(
                            "Si scope=regions tenés que elegir al menos 1 región/país."
                          );
                          return;
                        }

                        await setCollectionAdminBlock(col.id, {
                          blocked: true,
                          scope: adminBlock.scope,
                          regions:
                            adminBlock.scope === "regions"
                              ? adminBlock.regions
                              : [],
                          reasonCode,
                        });

                        const fresh = await fetchCollection(col.id);
                        setCol(fresh);

                        setAdminBlock(
                          fresh.adminBlock
                            ? {
                                reasonCode: fresh.adminBlock.reasonCode ?? "",
                                scope:
                                  fresh.adminBlock.scope === "regions"
                                    ? "regions"
                                    : "global",
                                regions: Array.isArray(fresh.adminBlock.regions)
                                  ? fresh.adminBlock.regions
                                  : [],
                              }
                            : DEFAULT_ADMIN_BLOCK_FORM
                        );
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Error");
                      }
                    }}
                  >
                    Bloquear
                  </Button>
                )}
              </Stack>
            </Box>
          )}
          {tab === 4 && col && (
          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Métricas del álbum / colección
            </Typography>
            <CollectionMetricsPanel collectionId={col.id} />
          </Box>
        )}
        </>
      )}
    </Container>
  );
}
