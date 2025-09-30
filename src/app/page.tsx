"use client";

import Link from "next/link";
import { Container, Box, Typography, Button } from "@mui/material";

export default function Home() {
  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 6 }}>
        <Typography variant="h4" gutterBottom>Melodía Backoffice</Typography>
        <Typography variant="body1" gutterBottom>
          Menú para usuarios administradores
        </Typography>

        <Box sx={{ mt: 3 }}>
          <Button component={Link} href="/admin/users" variant="contained">
            Listar Usuarios
          </Button>
          {/* <Button component={Link} href="/admin/songs" variant="contained">
            Ir a Canciones
          </Button>
          <Button component={Link} href="/admin/playlists" variant="contained">
            Ir a Playlists
          </Button> */}
        </Box>
      </Box>
    </Container>
  );
}
