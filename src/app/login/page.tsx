"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  TextField,
  Typography,
  Alert,
  InputAdornment,
  IconButton,
  CircularProgress,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import LoginRounded from "@mui/icons-material/LoginRounded";
import { loginBackoffice } from "@/lib/backofficeAuth";

export default function LoginPage() {
  const router = useRouter();

  // UI state
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPwd, setShowPwd] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Lee ?next=... de la URL (sin useSearchParams para evitar Suspense)
  const nextPath = React.useMemo(() => {
    if (typeof window === "undefined") return "/admin/users";
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get("next") || "/admin/users";
    } catch {
      return "/admin/users";
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await loginBackoffice(email.trim(), password);
      router.replace(nextPath);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "No se pudo iniciar sesión.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        background:
          "radial-gradient(1200px 600px at 20% -20%, #e8f0ff 0%, transparent 60%), radial-gradient(900px 500px at 120% 120%, #ffecec 0%, transparent 60%)",
        p: 2,
      }}
    >
      <Card
        elevation={6}
        sx={{
          width: "100%",
          maxWidth: 420,
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <CardHeader
          title={
            <Box>
              <Typography variant="h5" fontWeight={700}>
                Melodía · Backoffice
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Iniciar sesión
              </Typography>
            </Box>
          }
          sx={{ pb: 0, px: 3, pt: 3 }}
        />

        <CardContent sx={{ px: 3, pb: 3, pt: 2 }}>
          <Box component="form" onSubmit={handleSubmit}>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              fullWidth
              required
              sx={{ mb: 2 }}
            />

            <TextField
              label="Password"
              type={showPwd ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              fullWidth
              required
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="Mostrar/ocultar contraseña"
                      onClick={() => setShowPwd((v) => !v)}
                      edge="end"
                    >
                      {showPwd ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              startIcon={<LoginRounded />}
              disabled={loading}
            >
              {loading ? (
                <CircularProgress size={22} sx={{ color: "white" }} />
              ) : (
                "Ingresar"
              )}
            </Button>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", textAlign: "center", mt: 1.5 }}
            >
              Acceso reservado a administradores
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
