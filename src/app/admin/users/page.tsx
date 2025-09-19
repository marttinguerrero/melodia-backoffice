"use client";

import { useEffect, useState } from "react";
import {
  Container, Box, Typography, Paper, Table, TableHead, TableRow,
  TableCell, TableBody, CircularProgress, Alert, TextField, InputAdornment
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";

type User = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  username: string;
  is_artist: boolean;
  created_at: string;
  updated_at: string;
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/go/backoffice/users", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json(); // { count, result: User[] }
        setUsers(Array.isArray(json) ? json : json?.result ?? []);
      } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : "Error";
            setErr(msg);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = users.filter(u => {
    const t = q.toLowerCase();
    return (
      u.first_name.toLowerCase().includes(t) ||
      u.last_name.toLowerCase().includes(t) ||
      u.username.toLowerCase().includes(t) ||
      u.email.toLowerCase().includes(t)
    );
  });

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 6 }}>
        <Typography variant="h5" gutterBottom>Usuarios</Typography>
        <Box sx={{ my: 2, maxWidth: 360 }}>
          <TextField
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre, usuario o email..."
            size="small"
            fullWidth
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
            }}
          />
        </Box>
        {loading && <CircularProgress />}
        {err && <Alert severity="error">{err}</Alert>}

        {!loading && !err && (
          <Paper>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Usuario</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Artista</TableCell>
                  <TableCell>Creado</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map(u => (
                  <TableRow key={u.id} hover>
                    <TableCell>{u.id}</TableCell>
                    <TableCell>{u.first_name} {u.last_name}</TableCell>
                    <TableCell>{u.username}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.is_artist ? "Sí" : "No"}</TableCell>
                    <TableCell>{new Date(u.created_at).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center">Sin resultados</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Paper>
        )}
      </Box>
    </Container>
  );
}
