// src/app/admin/page.tsx
"use client";

import Link from "next/link";
import {
  Container,
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Stack,
} from "@mui/material";
import CollectionsBookmarkRoundedIcon from "@mui/icons-material/CollectionsBookmarkRounded";
import GroupRoundedIcon from "@mui/icons-material/GroupRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import BackToMenuButton from "@/app/components/BackToMenuButton";
import EqualizerRoundedIcon from "@mui/icons-material/EqualizerRounded";

export default function AdminIndexPage() {
  return (
    <Container maxWidth="lg">
      <BackToMenuButton />
      <Box sx={{ py: 6 }}>
        <Typography variant="h4" gutterBottom>
          Administración
        </Typography>
        <Typography variant="body1" color="text.secondary" gutterBottom>
          Elegí un módulo para continuar.
        </Typography>

        {/* Contenedor principal de tarjetas */}
        <Stack spacing={3} sx={{ mt: 2 }}>
          {/* Catálogo */}
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <CollectionsBookmarkRoundedIcon />
                  <Typography variant="h6">Catálogo</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Explorar y buscar canciones y colecciones.
                </Typography>
                <Button
                  component={Link}
                  href="/admin/catalog"
                  variant="contained"
                  fullWidth
                >
                  Abrir catálogo
                </Button>
              </Stack>
            </CardContent>
          </Card>

          {/* Métricas de usuario */}
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <InsightsRoundedIcon />
                  <Typography variant="h6">Métricas de usuario</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Uso, crecimiento y retención del producto (tiempo real + filtros).
                </Typography>
                <Button
                  fullWidth
                  variant="outlined"
                  component={Link}
                  href="/admin/metrics"
                >
                  Ver métricas
                </Button>
              </Stack>
            </CardContent>
          </Card>

          {/* Usuarios */}
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <GroupRoundedIcon />
                  <Typography variant="h6">Usuarios</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Ver y gestionar usuarios del sistema.
                </Typography>
                <Button
                  component={Link}
                  href="/admin/users"
                  variant="contained"
                  fullWidth
                >
                  Listar usuarios
                </Button>
              </Stack>
            </CardContent>
          </Card>
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <EqualizerRoundedIcon />
                  <Typography variant="h6">Métricas de artistas</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  KPIs del artista, top canciones, mercados y playlists (con filtros y export).
                </Typography>
                <Button
                  fullWidth
                  variant="outlined"
                  component={Link}
                  href="/admin/metrics/artists"
                >
                  Ver métricas de artistas
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Box>
    </Container>
  );
}
