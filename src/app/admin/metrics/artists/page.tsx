"use client";

import { useMemo, useState } from "react";
import { Alert, Box, Container, Divider, Stack, TextField, Typography } from "@mui/material";
import BackToAdminButton from "@/app/components/BackToAdminButton";
import ArtistMetricsPanel from "@/app/components/metrics/ArtistsMetricsPanel";

export default function ArtistMetricsPage() {
  const [artistId, setArtistId] = useState("");

  const id = useMemo(() => artistId.trim(), [artistId]);
  const hasId = id.length > 0;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <BackToAdminButton />

      <Stack spacing={2}>
        <Typography variant="h5">Métricas de artistas</Typography>

        <TextField
          label="Artist ID"
          fullWidth
          value={artistId}
          onChange={(e) => setArtistId(e.target.value)}
          placeholder="Pegá el user_id del artista (UUID)"
        />

        {!hasId && (
          <Alert severity="info">
            Ingresá un Artist ID para visualizar el dashboard.
          </Alert>
        )}

        <Divider />

        <Box>
          {hasId && <ArtistMetricsPanel artistId={id} />}
        </Box>
      </Stack>
    </Container>
  );
}
