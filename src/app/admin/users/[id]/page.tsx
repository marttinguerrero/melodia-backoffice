// src/app/admin/users/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid, // si no usás MUI v6, cambiá por Box y Stack
  Paper,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import LockOpenRoundedIcon from "@mui/icons-material/LockOpenRounded";

import {
  type BackofficeUser,
  type UserStatus,
  getUser,
  isBlocked,
  toggleUserStatus,
} from "@/lib/backofficeApi";

type ConfirmState = {
  open: boolean;
  nextStatus: UserStatus | null;
};

type SnackState = {
  open: boolean;
  message: string;
  severity: "success" | "error" | "info" | "warning";
};

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>(); // <-- UUID string
  const router = useRouter();

  const [user, setUser] = useState<BackofficeUser | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [err, setErr] = useState<string | null>(null);

  const [confirm, setConfirm] = useState<ConfirmState>({
    open: false,
    nextStatus: null,
  });

  const [snack, setSnack] = useState<SnackState>({
    open: false,
    message: "",
    severity: "success",
  });

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        setErr(null);
        const u = await getUser(id); // <-- string OK
        setUser(u);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Error al cargar el usuario");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  function openConfirm(next: UserStatus) {
    setConfirm({ open: true, nextStatus: next });
  }
  function closeConfirm() {
    setConfirm({ open: false, nextStatus: null });
  }

  async function onConfirmToggle() {
    if (!user || !confirm.nextStatus) return;
    try {
      const updated = await toggleUserStatus(user);
      setUser(updated);
      setSnack({
        open: true,
        severity: "success",
        message: isBlocked(updated)
          ? `Usuario ${updated.username} bloqueado`
          : `Usuario ${updated.username} activado`,
      });
    } catch (e) {
      setSnack({
        open: true,
        severity: "error",
        message:
          e instanceof Error
            ? e.message
            : "No se pudo actualizar el estado del usuario",
      });
    } finally {
      closeConfirm();
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <Button
          startIcon={<ArrowBackRoundedIcon />}
          onClick={() => router.push("/admin/users")}
          size="small"
        >
          Volver
        </Button>
        <Typography variant="h5" sx={{ ml: 1 }}>
          Detalle de usuario
        </Typography>
      </Stack>

      {err && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {err}
        </Alert>
      )}

      {loading && <Typography>Cargando…</Typography>}

      {!loading && user && (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="subtitle2" color="text.secondary">
              ID
            </Typography>
            <Typography sx={{ fontFamily: "monospace", wordBreak: "break-all" }}>
              {user.id}
            </Typography>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Nombre
                </Typography>
                <Typography>
                  {[user.first_name, user.last_name].filter(Boolean).join(" ") ||
                    "(sin nombre)"}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Usuario
                </Typography>
                <Typography>{user.username}</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Email
                </Typography>
                <Typography>{user.email}</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Rol
                </Typography>
                <Typography>{user.is_artist ? "Artista" : "Oyente"}</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Estado
                </Typography>
                <Chip
                  label={isBlocked(user) ? "Bloqueado" : "Activo"}
                  color={isBlocked(user) ? "default" : "success"}
                  size="small"
                  variant={isBlocked(user) ? "outlined" : "filled"}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Creado
                </Typography>
                <Typography>
                  {new Date(user.created_at).toLocaleString()}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Actualizado
                </Typography>
                <Typography>
                  {new Date(user.updated_at).toLocaleString()}
                </Typography>
              </Grid>
              {user.last_login && (
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Último login
                  </Typography>
                  <Typography>{new Date(user.last_login).toLocaleString()}</Typography>
                </Grid>
              )}
            </Grid>

            <Box sx={{ pt: 1 }}>
              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  color={isBlocked(user) ? "success" : "error"}
                  startIcon={
                    isBlocked(user) ? (
                      <LockOpenRoundedIcon />
                    ) : (
                      <BlockRoundedIcon />
                    )
                  }
                  onClick={() =>
                    openConfirm(isBlocked(user) ? "active" : "blocked")
                  }
                >
                  {isBlocked(user) ? "Desbloquear" : "Bloquear"}
                </Button>

                <Button
                  component={Link}
                  href="/admin/users"
                  variant="text"
                  color="inherit"
                >
                  Volver al listado
                </Button>
              </Stack>
            </Box>
          </Stack>
        </Paper>
      )}

      {/* Confirmación */}
      <Dialog open={confirm.open} onClose={closeConfirm}>
        <DialogTitle>
          {confirm.nextStatus === "blocked"
            ? "Bloquear usuario"
            : "Activar usuario"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {user
              ? `¿Confirmás ${
                  confirm.nextStatus === "blocked" ? "bloquear" : "activar"
                } a “${user.username}”?`
              : null}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeConfirm}>Cancelar</Button>
          <Button
            variant="contained"
            color={confirm.nextStatus === "blocked" ? "error" : "primary"}
            onClick={onConfirmToggle}
          >
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snack.open}
        autoHideDuration={2600}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          severity={snack.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Container>
  );
}
