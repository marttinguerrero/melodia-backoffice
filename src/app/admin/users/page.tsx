// src/app/admin/users/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  InputAdornment,
  Snackbar,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Stack,
  Paper,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import LockOpenRoundedIcon from "@mui/icons-material/LockOpenRounded";

import {
  type BackofficeUser,
  type UserStatus,
  fetchUsers,
  isBlocked,
  toggleUserStatus,
} from "@/lib/backofficeApi";

type ConfirmState = {
  open: boolean;
  user: BackofficeUser | null;
  nextStatus: UserStatus | null;
};

type SnackState = {
  open: boolean;
  message: string;
  severity: "success" | "error" | "info" | "warning";
};

export default function UsersPage() {
  const [users, setUsers] = useState<BackofficeUser[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [q, setQ] = useState<string>("");
  const [confirm, setConfirm] = useState<ConfirmState>({
    open: false,
    user: null,
    nextStatus: null,
  });
  const [snack, setSnack] = useState<SnackState>({
    open: false,
    message: "",
    severity: "success",
  });

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const data = await fetchUsers();
        setUsers(data);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Error cargando usuarios";
        setSnack({ open: true, severity: "error", message: msg });
      } finally {
        setLoading(false);
      }
    };
    run();
  }, []);

  const filtered: BackofficeUser[] = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return users;
    return users.filter((u) => {
      const haystack = [
        u.id,
        u.email,
        u.username,
        u.first_name,
        u.last_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [users, q]);

  function openConfirm(u: BackofficeUser) {
    const next: UserStatus = isBlocked(u) ? "active" : "blocked";
    setConfirm({ open: true, user: u, nextStatus: next });
  }

  function closeConfirm() {
    setConfirm({ open: false, user: null, nextStatus: null });
  }

  async function onConfirmToggle() {
    if (!confirm.user || !confirm.nextStatus) return;
    try {
      const updated = await toggleUserStatus(confirm.user);
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
      setSnack({
        open: true,
        severity: "success",
        message: isBlocked(updated)
          ? `Usuario ${updated.username} bloqueado`
          : `Usuario ${updated.username} activado`,
      });
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "No se pudo actualizar el estado";
      setSnack({ open: true, severity: "error", message: msg });
    } finally {
      closeConfirm();
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Typography variant="h5">Usuarios</Typography>

        <Button
          component={Link}
          href="/admin/backoffice-users/new"
          variant="contained"
          size="small"
        >
          Crear usuario
        </Button>
      </Stack>

      <Box sx={{ mb: 2 }}>
        <TextField
          fullWidth
          placeholder="Buscar por nombre, usuario o email..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Usuario</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Rol</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((u) => {
              const fullName =
                [u.first_name, u.last_name].filter(Boolean).join(" ") ||
                "(sin nombre)";
              return (
                <TableRow key={u.id} hover>
                  <TableCell sx={{ maxWidth: 240, fontFamily: "monospace" }}>
                    {u.id}
                  </TableCell>
                  <TableCell>{fullName}</TableCell>
                  <TableCell>{u.username}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.is_artist ? "Artista" : "Oyente"}</TableCell>
                  <TableCell>
                    <Chip
                      label={isBlocked(u) ? "Bloqueado" : "Activo"}
                      color={isBlocked(u) ? "default" : "success"}
                      size="small"
                      variant={isBlocked(u) ? "outlined" : "filled"}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="end">
                      {/* VER: usar el UUID string tal cual */}
                      <IconButton
                        component={Link}
                        href={`/admin/users/${encodeURIComponent(u.id)}`}
                        size="small"
                        aria-label="Ver"
                      >
                        <VisibilityRoundedIcon fontSize="small" />
                      </IconButton>

                      <IconButton
                        color={isBlocked(u) ? "success" : "error"}
                        size="small"
                        aria-label={isBlocked(u) ? "Desbloquear" : "Bloquear"}
                        onClick={() => openConfirm(u)}
                      >
                        {isBlocked(u) ? (
                          <LockOpenRoundedIcon fontSize="small" />
                        ) : (
                          <BlockRoundedIcon fontSize="small" />
                        )}
                      </IconButton>
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}

            {!loading && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  Sin resultados
                </TableCell>
              </TableRow>
            )}

            {loading && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  Cargando…
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Confirmación bloqueo/desbloqueo */}
      <Dialog open={confirm.open} onClose={closeConfirm}>
        <DialogTitle>
          {confirm.nextStatus === "blocked" ? "Bloquear usuario" : "Activar usuario"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {confirm.user
              ? `¿Confirmás ${
                  confirm.nextStatus === "blocked" ? "bloquear" : "activar"
                } a “${confirm.user.username}”?`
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

      {/* Snackbar de resultado */}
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
