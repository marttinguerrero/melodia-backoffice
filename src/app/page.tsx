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
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import PersonAddRoundedIcon from "@mui/icons-material/PersonAddRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import LogoutButton from "@/app/components/LogoutButton";

export default function Home() {
  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 6 }}>
        <Typography variant="h4" gutterBottom>
          Melodía · Backoffice
        </Typography>
        <Typography variant="body1" color="text.secondary" gutterBottom>
          Panel de administración — accesos rápidos.
        </Typography>

        <Stack spacing={3} sx={{ mt: 2 }}>
          {/* Administración */}
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <DashboardRoundedIcon />
                  <Typography variant="h6">Administración</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Elegí un módulo para continuar.
                </Typography>
                <Button
                  component={Link}
                  href="/admin"
                  variant="contained"
                  fullWidth
                >
                  Abrir administración
                </Button>
              </Stack>
            </CardContent>
          </Card>

          {/* Alta de admin */}
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <PersonAddRoundedIcon />
                  <Typography variant="h6">Dar de alta administrador</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Crear nuevos usuarios del backoffice.
                </Typography>
                <Button
                  component={Link}
                  href="/admin/backoffice-users/new"
                  variant="outlined"
                  fullWidth
                >
                  Crear admin
                </Button>
              </Stack>
            </CardContent>
          </Card>

          {/* Cerrar sesión */}
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <LogoutRoundedIcon />
                  <Typography variant="h6">Cerrar sesión</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Salir del backoffice de forma segura.
                </Typography>
                <LogoutButton />
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Box>
    </Container>
  );
}
