"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Container, Box, Typography, Paper, Stack, Button,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions
} from "@mui/material";
import { getUser, updateUserStatus, isBlocked, type BackofficeUser, type UserStatus } from "@/lib/backofficeApi";

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Number(params.id);

  const [user, setUser] = useState<BackofficeUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<{ open: boolean; next: UserStatus }>({ open: false, next: "blocked" });

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const u = await getUser(id);
        setUser(u);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Error");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function apply(next: UserStatus) {
    if (!user) return;
    setBusy(true);
    try {
      const updated = await updateUserStatus(user.id, next);
      setUser(updated);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error actualizando estado");
    } finally {
      setBusy(false);
      setConfirm({ open: false, next: "blocked" });
    }
  }

  if (loading) return <Container sx={{ py: 6 }}><CircularProgress /></Container>;
  if (err) return <Container sx={{ py: 6 }}><Alert severity="error">{err}</Alert></Container>;
  if (!user) return <Container sx={{ py: 6 }}><Alert severity="warning">Usuario no encontrado</Alert></Container>;

  const blocked = isBlocked(user);
  const roleLabel = user.is_artist ? "Artista" : "Oyente";
  const next: UserStatus = blocked ? "active" : "blocked";

  return (
    <Container maxWidth="md">
      <Box sx={{ py: 6, display: "grid", gap: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h5">Usuario #{user.id}</Typography>
          <Stack direction="row" spacing={1}>
            <Button onClick={() => router.push("/admin/users")} variant="outlined">Volver</Button>
            <Button
              variant="contained"
              color={blocked ? "success" : "error"}
              disabled={busy}
              onClick={() => setConfirm({ open: true, next })}
            >
              {blocked ? "Desbloquear" : "Bloquear"}
            </Button>
          </Stack>
        </Stack>

        <Paper sx={{ p: 2, display: "grid", gap: 1.5 }}>
          <Typography><b>Nombre:</b> {user.first_name} {user.last_name}</Typography>
          <Typography><b>Usuario:</b> {user.username}</Typography>
          <Typography><b>Email:</b> {user.email}</Typography>
          <Typography><b>Rol:</b> {roleLabel}</Typography>
          <Typography><b>Estado:</b> {blocked ? "Bloqueado" : "Activo"}</Typography>
          <Typography><b>Creado:</b> {new Date(user.created_at).toLocaleString()}</Typography>
          <Typography><b>Actualizado:</b> {new Date(user.updated_at).toLocaleString()}</Typography>
          <Typography><b>Última conexión:</b> {user.last_login ? new Date(user.last_login).toLocaleString() : "—"}</Typography>
        </Paper>
      </Box>

      <Dialog open={confirm.open} onClose={() => setConfirm({ open: false, next: "blocked" })}>
        <DialogTitle>{confirm.next === "blocked" ? "Bloquear usuario" : "Desbloquear usuario"}</DialogTitle>
        <DialogContent>
          ¿Confirmás {confirm.next === "blocked" ? "bloquear" : "desbloquear"} al usuario #{user.id}?
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm({ open: false, next: "blocked" })}>Cancelar</Button>
          <Button
            onClick={() => apply(confirm.next)}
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
