"use client";
import { useEffect, useState } from "react";
import {
  Container, Box, Typography, Paper, Table, TableHead, TableRow,
  TableCell, TableBody, CircularProgress, Alert
} from "@mui/material";

type Song = { id: number; title: string; artist: string };

export default function SongsPage() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/songs", { cache: "no-store" });
        if (!res.ok) throw new Error("Error al cargar canciones");
        const json = await res.json();

        // json puede ser: [ ... ]  o  { data: [ ... ] }
        const list: Song[] = Array.isArray(json) ? json : json?.data ?? [];
        setSongs(list);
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
                <TableCell>Título</TableCell>
                <TableCell>Artista</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {songs.map(song => (
                <TableRow key={song.id} hover>
                  <TableCell>{song.id}</TableCell>
                  <TableCell>{song.title}</TableCell>
                  <TableCell>{song.artist}</TableCell>
                </TableRow>
              ))}
              {songs.length === 0 && (
                <TableRow><TableCell colSpan={3} align="center">Sin canciones</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      </Box>
    </Container>
  );
}
