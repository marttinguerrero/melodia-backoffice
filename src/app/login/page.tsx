// src/app/login/page.tsx
"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Alert,
  Stack,
} from "@mui/material";

// Evita prerender estático
export const dynamic = "force-dynamic";

function LoginForm() {
    const params = useSearchParams(); // ✅ OK dentro de <Suspense>
    const router = useRouter();

    // Si llega ?next=/admin/users lo respetamos; default: /admin/users
    const nextParam = params.get("next");
    const next = nextParam && nextParam.startsWith("/") ? nextParam : "/"; // fallback a HOME
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [err, setErr] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

async function onSubmit(e: React.FormEvent) { 
    e.preventDefault();
    setBusy(true);
    setErr(null);

    try {
      // 1) Login contra la API de Go (vía proxy)
      const loginRes = await fetch("/api/go/backoffice/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ email, password }),
      });

      if (!loginRes.ok) {
        let msg = `HTTP ${loginRes.status}`;
        try {
          const data = await loginRes.json();
          msg = data?.error || data?.message || msg;
        } catch {}
        if (loginRes.status === 401) msg = "Credenciales inválidas";
        throw new Error(msg);
      }

      const { user } = await loginRes.json();

      // 2) Guardar sesión en cookie httpOnly del backoffice
      const sessRes = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // guardamos lo mínimo necesario (id, email, username)
        body: JSON.stringify({ user }),
      });
      if (!sessRes.ok) {
        throw new Error("No se pudo establecer la sesión");
      }

      // 3) Redirigir al destino
      router.push(next);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ py: 6 }}>
        <Typography variant="h5" gutterBottom>
          Iniciar sesión
        </Typography>

        {err && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {err}
          </Alert>
        )}

        <form onSubmit={onSubmit}>
          <Stack spacing={2}>
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
              disabled={busy}
            />
            <TextField
              label="Contraseña"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              disabled={busy}
            />
            <Button type="submit" variant="contained" disabled={busy}>
              Entrar
            </Button>
          </Stack>
        </form>
      </Box>
    </Container>
  );
}

export default function Page() {
  // ✅ useSearchParams dentro de Suspense
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
