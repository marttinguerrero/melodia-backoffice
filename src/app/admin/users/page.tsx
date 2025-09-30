"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Container, Box, Typography, Paper, Table, TableHead, TableRow, TableCell, TableBody,
  CircularProgress, Alert, TextField, InputAdornment, Button, Stack, Dialog, DialogTitle,
  DialogContent, DialogActions
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import {
  fetchUsers, updateUserStatus, isBlocked, type BackofficeUser, type UserStatus
} from "@/lib/backofficeApi";

export default function UsersPage() {
  const [users, setUsers] = useState<BackofficeUser[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [confirm, setConfirm] = useState<{ open: boolean; id: number | null; next: UserStatus }>({
    open: false, id: null, next: "blocked",
  });

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await fetchUsers();
        setUsers(data);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Error");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return users;
    return users.filter(u =>
      (u.first_name ?? "").toLowerCase().includes(t) ||
      (u.last_name ?? "").toLowerCase().includes(t) ||
      (u.username ?? "").toLowerCase().includes(t) ||
      (u.email ?? "").toLowerCase().includes(t)
    );
  }, [q, users]);

  async function applyStatus(id: number, next: UserStatus) {
    setBusyId(id);
    try {
      const updated = await updateUserStatus(id, next);
      setUsers(prev => prev.map(u => (u.id === id ? updated : u)));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error actualizando estado");
    } finally {
      setBusyId(null);
      setConfirm({ open: false, id: null, next: "blocked" });
    }
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 6, display: "grid", gap: 2 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="h5">Usuarios</Typography>
          {/* Acciones de administración (CA 3): Crear usuario */}
          <Button component={Link} href="/admin/users/new" variant="contained">
            Crear usuario
          </Button>
        </Box>

        <Box sx={{ maxWidth: 420 }}>
          <TextField
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre, usuario o email..."
            size="small"
            fullWidth
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
            }}
          />
        </Box>

        {loading && <CircularProgress />}
        {err && <Alert severity="error">{err}</Alert>}

        {!loading && !err && (
          <Paper>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Usuario</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Rol</TableCell>       {/* CA 2: rol visible */}
                  <TableCell>Estado</TableCell>    {/* CA 1/CA 2: estado visible */}
                  <TableCell align="right">Acciones</TableCell> {/* CA 3: acciones */}
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map(u => {
                  const blocked = isBlocked(u);
                  const roleLabel = u.is_artist ? "Artista" : "Oyente";
                  const nextStatus: UserStatus = blocked ? "active" : "blocked";
                  return (
                    <TableRow key={u.id} hover>
                      <TableCell>{u.id}</TableCell>
                      <TableCell>{u.first_name} {u.last_name}</TableCell>
                      <TableCell>{u.username}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>{roleLabel}</TableCell>
                      <TableCell>{blocked ? "Bloqueado" : "Activo"}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button component={Link} href={`/admin/users/${u.id}`} size="small" variant="outlined">
                            Ver
                          </Button>
                          <Button
                            size="small"
                            color={blocked ? "success" : "error"}
                            disabled={busyId === u.id}
                            onClick={() => setConfirm({ open: true, id: u.id, next: nextStatus })}
                            variant="contained"
                          >
                            {blocked ? "Desbloquear" : "Bloquear"}
                          </Button>
                          {/* Si más adelante agregan DELETE /users/{id}, acá va "Eliminar" */}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {/* CA 3 (visualizar) - ausencia de usuarios */}
                {!loading && filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      No hay usuarios disponibles
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Paper>
        )}
      </Box>

      {/* CA 3 (bloquear) - confirmación */}
      <Dialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, id: null, next: "blocked" })}
      >
        <DialogTitle>
          {confirm.next === "blocked" ? "Bloquear usuario" : "Desbloquear usuario"}
        </DialogTitle>
        <DialogContent>
          ¿Confirmás {confirm.next === "blocked" ? "bloquear" : "desbloquear"} al usuario #{confirm.id}?
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm({ open: false, id: null, next: "blocked" })}>
            Cancelar
          </Button>
          <Button
            onClick={() => confirm.id && applyStatus(confirm.id, confirm.next)}
            variant="contained"
            color={confirm.next === "blocked" ? "error" : "success"}
          >
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
