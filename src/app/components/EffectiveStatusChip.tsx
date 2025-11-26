// src/app/components/EffectiveStatusChip.tsx
import Chip from "@mui/material/Chip";
import type { SxProps, Theme } from "@mui/material/styles";
import type { EffectiveStatus } from "@/lib/contentApi";

type Props = {
  status: EffectiveStatus;
  sx?: SxProps<Theme>;
};

export default function EffectiveStatusChip({ status }: { status: EffectiveStatus }) {
  if (status === "Publicado") return <Chip size="small" label="Publicado" color="success" />;
  if (status === "Programado") return <Chip size="small" label="Programado" color="warning" />;
  if (status === "No-disponible-región") return <Chip size="small" label="No disponible (región)" color="info" />;
  if (status === "Bloqueado-admin") return <Chip size="small" label="Bloqueado (admin)" color="error" />;
  return <Chip size="small" label={status} />;
}
