"use client";

import Link from "next/link";
import { Container, Box, Typography, Button } from "@mui/material";

export default function Home() {
  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 6 }}>
        <Typography variant="h4" gutterBottom>Melodia · Backoffice</Typography>
        <Typography variant="body1" gutterBottom>
          Demo mínima: tabla de usuarios con fetch a /api/users.
        </Typography>

        <Box sx={{ mt: 3 }}>
          <Button component={Link} href="/admin/users" variant="contained">
            Ir a Usuarios
          </Button>
        </Box>
      </Box>
    </Container>
  );
}
