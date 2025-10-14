"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Container, Box, Paper, Typography, Stack, TextField, Button, Alert } from "@mui/material";
import { createBackofficeUser } from "@/lib/backofficeAuth";

export default function NewBackofficeUserPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const user = await createBackofficeUser(username, email, pwd);
      setMsg(`Usuario creado: ${user.username} (${user.email})`);
      setUsername("");
      setEmail("");
      setPwd("");
      // router.push("/admin/users"); // si querés redirigir
    } catch (e) {
      const m = e instanceof Error ? e.message : "Error creando usuario";
      setErr(m);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ py: 6 }}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h6" gutterBottom>Crear usuario de Backoffice</Typography>
          {msg && <Alert severity="success" sx={{ mb: 2 }}>{msg}</Alert>}
          {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}

          <form onSubmit={onSubmit}>
            <Stack spacing={2}>
              <TextField label="Usuario" value={username} onChange={(e) => setUsername(e.target.value)} required />
              <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <TextField label="Contraseña" type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} required />
              <Button type="submit" variant="contained" disabled={busy}>
                {busy ? "Creando..." : "Crear"}
              </Button>
            </Stack>
          </form>
        </Paper>
      </Box>
    </Container>
  );
}
