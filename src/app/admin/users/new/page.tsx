"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Container, Box, Typography, Paper, TextField, FormControlLabel,
  Checkbox, Stack, Button, Alert
} from "@mui/material";
import { createUser, type CreateUserInput } from "@/lib/backofficeApi";

export default function NewUserPage() {
  const router = useRouter();
  const [form, setForm] = useState<CreateUserInput>({
    email: "",
    first_name: "",
    last_name: "",
    username: "",
    password: "",
    is_artist: false,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const u = await createUser(form);
      // Ir al detalle recién creado
      router.push(`/admin/users/${u.id}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error creando usuario");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ py: 6, display: "grid", gap: 2 }}>
        <Typography variant="h5">Crear usuario</Typography>
        {err && <Alert severity="error">{err}</Alert>}

        <Paper sx={{ p: 2 }} component="form" onSubmit={onSubmit}>
          <Stack spacing={2}>
            <TextField
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Nombre"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                required
                fullWidth
              />
              <TextField
                label="Apellido"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                required
                fullWidth
              />
            </Stack>
            <TextField
              label="Usuario"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
            />
            <TextField
              label="Contraseña"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.is_artist}
                  onChange={(e) => setForm({ ...form, is_artist: e.target.checked })}
                />
              }
              label="Es artista"
            />
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button onClick={() => router.push("/admin/users")} variant="outlined">Cancelar</Button>
              <Button type="submit" disabled={busy} variant="contained">Guardar</Button>
            </Stack>
          </Stack>
        </Paper>
      </Box>
    </Container>
  );
}
