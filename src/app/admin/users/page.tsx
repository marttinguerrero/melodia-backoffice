"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  Container, Box, Typography, Paper, Table, TableHead, TableRow, TableCell,
  TableBody, CircularProgress, Alert, TextField, InputAdornment
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";

type User = {
  id: number;
  name: string;
  email: string;
  username?: string;
};

export default function UsersPage() {
  const [data, setData] = useState<User[]>([]);
  const [filtered, setFiltered] = useState<User[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const res = await axios.get<User[]>("/api/users", { headers: { "Cache-Control": "no-cache" } });
        if (!mounted) return;
        setData(res.data);
        setFiltered(res.data);
      } catch (e: any) {
        setErr(e?.message ?? "Error");
      } finally {
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const ql = q.toLowerCase();
    setFiltered(
      data.filter(u =>
        u.name.toLowerCase().includes(ql) ||
        u.email.toLowerCase().includes(ql) ||
        (u.username ?? "").toLowerCase().includes(ql)
      )
    );
  }, [q, data]);

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 6 }}>
        <Typography variant="h5" gutterBottom>Usuarios</Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Ejemplo mínimo: fetch a <code>/api/users</code> → tabla con búsqueda por nombre/email/username.
        </Typography>

        <Box sx={{ my: 2, maxWidth: 360 }}>
          <TextField
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar usuarios..."
            size="small"
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start"><SearchIcon /></InputAdornment>
              ),
            }}
          />
        </Box>

        {loading && <CircularProgress />}
        {err && <Alert severity="error">{err}</Alert>}

        {!loading && !err && (
          <Paper sx={{ width: "100%", overflow: "hidden" }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Usuario</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell>{u.id}</TableCell>
                    <TableCell>{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.username ?? "-"}</TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} align="center">Sin resultados</TableCell>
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
