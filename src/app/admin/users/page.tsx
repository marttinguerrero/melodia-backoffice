// src/app/admin/users/page.tsx
"use client";
import BackToAdminButton from "@/app/components/BackToAdminButton";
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
  Tooltip,
} from "@mui/material";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import LockOpenRoundedIcon from "@mui/icons-material/LockOpenRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import DeleteForeverRoundedIcon from "@mui/icons-material/DeleteForeverRounded";

import {
  type BackofficeUser,
  type UserStatus,
  fetchUsers,
  isBlocked,
  // ⬇️ estos dos deben estar exportados por tu lib (ver nota)
  toggleUserRole,
  deleteUser,
  // el que ya usabas para bloquear/desbloquear
  toggleUserStatus,
  
} from "@/lib/backofficeApi";

/* ---------------------------------- tipos ---------------------------------- */

type ConfirmState = {
  open: boolean;
  user: BackofficeUser | null;
  nextStatus: UserStatus | null; // para bloquear/activar
};

type ConfirmRoleState = {
  open: boolean;
  user: BackofficeUser | null;
  nextIsArtist: boolean | null;
  stageName: string; 
};

type ConfirmDeleteState = {
  open: boolean;
  user: BackofficeUser | null;
};

type SnackState = {
  open: boolean;
  message: string;
  severity: "success" | "error" | "info" | "warning";
};

/* --------------------------------- página ---------------------------------- */

export default function UsersPage() {
  const [users, setUsers] = useState<BackofficeUser[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [q, setQ] = useState<string>("");

  // dialogs
  const [confirm, setConfirm] = useState<ConfirmState>({
    open: false,
    user: null,
    nextStatus: null,
  });
  const [confirmRole, setConfirmRole] = useState<ConfirmRoleState>({
    open: false,
    user: null,
    nextIsArtist: null,
    stageName: "",
  });
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteState>({
    open: false,
    user: null,
  });

  // snackbar
  const [snack, setSnack] = useState<SnackState>({
    open: false,
    message: "",
    severity: "success",
  });

  /* ------------------------------- lifecycle ------------------------------- */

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

  /* -------------------------------- filtros -------------------------------- */

  const hasUsers = users.length > 0;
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

  /* ----------------------- bloquear / desbloquear -------------------------- */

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
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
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

  /* ------------------------------ cambiar rol ------------------------------ */

  function openConfirmRole(u: BackofficeUser) {
    const nextIsArtist = !u.is_artist;
    const prefill = [u.first_name, u.last_name].filter(Boolean).join(" ").trim() || u.username;
  
    setConfirmRole({
      open: true,
      user: u,
      nextIsArtist,
      stageName: nextIsArtist ? prefill : "",
    });
  }
  function closeConfirmRole() {
    setConfirmRole({ open: false, user: null, nextIsArtist: null, stageName: "" });
  }
  async function onConfirmRole() {
    if (!confirmRole.user || confirmRole.nextIsArtist === null) return;
  
    try {
      const updated = await toggleUserRole(confirmRole.user, confirmRole.stageName);
      setUsers((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setSnack({
        open: true,
        severity: "success",
        message: `Rol actualizado: ${updated.username} ahora es ${updated.is_artist ? "Artista" : "Oyente"}`,
      });
    } catch (e) {
      setSnack({
        open: true,
        severity: "error",
        message: e instanceof Error ? e.message : "No se pudo cambiar el rol",
      });
    } finally {
      closeConfirmRole();
    }
  }

  /* ------------------------------- eliminar ------------------------------- */

  function openConfirmDelete(u: BackofficeUser) {
    setConfirmDelete({ open: true, user: u });
  }
  function closeConfirmDelete() {
    setConfirmDelete({ open: false, user: null });
  }
  async function onConfirmDelete() {
    if (!confirmDelete.user) return;
    try {
      await deleteUser(confirmDelete.user.id);
      setUsers((prev) => prev.filter((u) => u.id !== confirmDelete.user!.id));
      setSnack({
        open: true,
        severity: "success",
        message: `Usuario ${confirmDelete.user.username} eliminado`,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "No se pudo eliminar";
      setSnack({ open: true, severity: "error", message: msg });
    } finally {
      closeConfirmDelete();
    }
  }

  /* --------------------------------- render -------------------------------- */

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <BackToAdminButton />
        <Typography variant="h5">Usuarios</Typography>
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
                  <TableCell>
                    <Chip
                      size="small"
                      label={u.is_artist ? "Artista" : "Oyente"}
                      color={u.is_artist ? "primary" : "default"}
                      variant={u.is_artist ? "filled" : "outlined"}
                    />
                  </TableCell>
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
                      <Tooltip title="Ver">
                        <IconButton
                          component={Link}
                          href={`/admin/users/${encodeURIComponent(u.id)}`}
                          size="small"
                          aria-label="Ver"
                        >
                          <VisibilityRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title={u.is_artist ? "Pasar a Oyente" : "Pasar a Artista"}>
                        <IconButton
                          size="small"
                          aria-label="Cambiar rol"
                          onClick={() => openConfirmRole(u)}
                        >
                          <SwapHorizRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title={isBlocked(u) ? "Desbloquear" : "Bloquear"}>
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
                      </Tooltip>

                      <Tooltip title="Eliminar">
                        <IconButton
                          color="error"
                          size="small"
                          aria-label="Eliminar"
                          onClick={() => openConfirmDelete(u)}
                        >
                          <DeleteForeverRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}

            {/* ✅ CA3: no hay usuarios en el sistema */}
            {!loading && !hasUsers && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  No hay usuarios disponibles.
                </TableCell>
              </TableRow>
            )}

            {/* ✅ Hay usuarios, pero el filtro no matchea nada */}
            {!loading && hasUsers && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  Sin resultados para la búsqueda actual.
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

      {/* Dialog: bloquear / activar */}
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

      {/* Dialog: cambiar rol */}
      <Dialog open={confirmRole.open} onClose={closeConfirmRole}>
        <DialogTitle>Cambiar rol</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {confirmRole.user
              ? `¿Confirmás cambiar el rol de “${confirmRole.user.username}” a ${
                  confirmRole.nextIsArtist ? "Artista" : "Oyente"
                }?`
              : null}
          </DialogContentText>

          {confirmRole.nextIsArtist && (
            <TextField
              autoFocus
              margin="dense"
              label="Stage name"
              fullWidth
              value={confirmRole.stageName}
              onChange={(e) => setConfirmRole((s) => ({ ...s, stageName: e.target.value }))}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeConfirmRole}>Cancelar</Button>
          <Button variant="contained" onClick={onConfirmRole}>
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog: eliminar */}
      <Dialog open={confirmDelete.open} onClose={closeConfirmDelete}>
        <DialogTitle>Eliminar usuario</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {confirmDelete.user
              ? `¿Eliminar definitivamente a “${confirmDelete.user.username}”? Esta acción no se puede deshacer.`
              : null}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeConfirmDelete}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={onConfirmDelete}>
            Eliminar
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
