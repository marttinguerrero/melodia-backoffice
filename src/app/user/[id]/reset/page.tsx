"use client";

import { useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import {
  Container, Box, Typography, Paper, TextField, Stack,
  Button, Alert, LinearProgress
} from "@mui/material";
import { confirmPasswordReset } from "@/lib/backofficeApi";

export default function ResetPasswordPage() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();

  const id = params.id;                 // UUID como string
  const token = search.get("token");    // si el mail trae ?token=...

  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const mismatch = (pwd.length > 0) && (pwd2.length > 0) && (pwd !== pwd2);
  const minLen = pwd.length >= 8;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setOk(null);

    if (mismatch) return setErr("Las contraseñas no coinciden");
    if (!minLen)  return setErr("La contraseña debe tener al menos 8 caracteres");

    try {
      setBusy(true);
      const res = await confirmPasswordReset(id, pwd, token);
      setOk(res.message ?? "Contraseña actualizada correctamente");
      // Si querés redirigir al login:
      // setTimeout(() => router.push("/login"), 2000);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al actualizar la contraseña");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ py: 6, display: "grid", gap: 2 }}>
        <Typography variant="h5">Restablecer contraseña</Typography>

        {busy && <LinearProgress />}
        {err && <Alert severity="error">{err}</Alert>}
        {ok && <Alert severity="success">{ok}</Alert>}

        <Paper component="form" onSubmit={onSubmit} sx={{ p: 3, display: "grid", gap: 2 }}>
          <TextField
            label="Nueva contraseña"
            type="password"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            required
            helperText="Mínimo 8 caracteres"
            disabled={busy}
          />
          <TextField
            label="Repetir contraseña"
            type="password"
            value={pwd2}
            onChange={(e) => setPwd2(e.target.value)}
            required
            error={mismatch}
            helperText={mismatch ? "Las contraseñas no coinciden" : " "}
            disabled={busy}
          />
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button onClick={() => router.back()} disabled={busy}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={busy || mismatch || !minLen}>
              Confirmar
            </Button>
          </Stack>
        </Paper>
      </Box>
    </Container>
  );
}
