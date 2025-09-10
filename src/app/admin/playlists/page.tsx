"use client";
import { useEffect, useState } from "react";
import {
  Container, Box, Typography, Paper, Table, TableHead, TableRow,
  TableCell, TableBody, CircularProgress, Alert
} from "@mui/material";

type Playlist = { id: number; name: string; description: string };

export default function PlaylistsPage() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/playlists", { cache: "no-store" });
        if (!res.ok) throw new Error("Error al cargar canciones");
        const json = await res.json();

        // json puede ser: [ ... ]  o  { data: [ ... ] }
        const list: Playlist[] = Array.isArray(json) ? json : json?.data ?? [];
        setPlaylists(list);
      } catch (e: any) {
        setError(e.message ?? "Error");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Box p={4}><CircularProgress /></Box>;
  if (error)   return <Box p={4}><Alert severity="error">{error}</Alert></Box>;

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 6 }}>
        <Typography variant="h5" gutterBottom>Canciones</Typography>
        <Paper>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Nombre</TableCell>
                <TableCell>Descripción</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {playlists.map(playlist => (
                <TableRow key={playlist.id} hover>
                  <TableCell>{playlist.id}</TableCell>
                  <TableCell>{playlist.name}</TableCell>
                  <TableCell>{playlist.description}</TableCell>
                </TableRow>
              ))}
              {playlists.length === 0 && (
                <TableRow><TableCell colSpan={3} align="center">Sin canciones</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      </Box>
    </Container>
  );
}
