"use client";

import BackToAdminButton from "@/app/components/BackToAdminButton";
import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Container,
  Divider,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import SongMetricsPanel from "@/app/components/metrics/SongMetricsPanel";
import CollectionMetricsPanel from "@/app/components/metrics/CollectionMetricsPanel";

type TabKey = "song" | "collection";

export default function MetricsContentPage() {
  const [tab, setTab] = useState<TabKey>("song");
  const [songId, setSongId] = useState("");
  const [collectionId, setCollectionId] = useState("");

  const currentId = useMemo(() => (tab === "song" ? songId : collectionId), [tab, songId, collectionId]);
  const hasId = currentId.trim().length > 0;

  return (
    <Container maxWidth={false} disableGutters sx={{ px: { xs: 2, md: 3 }, py: 4 }}>
      <BackToAdminButton />

      <Stack spacing={2}>
        <Typography variant="h5">Métricas de canciones y álbumes</Typography>

        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Tab value="song" label="Canción" />
          <Tab value="collection" label="Álbum / Colección" />
        </Tabs>

        <Box>
          {tab === "song" ? (
            <TextField
              label="Song ID"
              fullWidth
              value={songId}
              onChange={(e) => setSongId(e.target.value)}
              placeholder="Pegá el ObjectId de la canción"
            />
          ) : (
            <TextField
              label="Collection ID"
              fullWidth
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              placeholder="Pegá el ObjectId de la colección"
            />
          )}
        </Box>

        {!hasId && (
          <Alert severity="info">
            Ingresá un ID para visualizar las métricas. Se actualizan automáticamente (polling).
          </Alert>
        )}

        <Divider />

        {tab === "song" && hasId && <SongMetricsPanel songId={songId.trim()} />}
        {tab === "collection" && hasId && <CollectionMetricsPanel collectionId={collectionId.trim()} />}
      </Stack>
    </Container>
  );
}
