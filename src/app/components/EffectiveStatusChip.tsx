// src/app/components/EffectiveStatusChip.tsx
import Chip from "@mui/material/Chip";
import type { SxProps, Theme } from "@mui/material/styles";
import type { EffectiveStatus } from "@/lib/contentApi";

type Props = {
  status: EffectiveStatus;
  sx?: SxProps<Theme>;
};

export default function EffectiveStatusChip({ status, sx }: Props) {
  const color: "success" | "warning" | "error" | "default" =
    status === "Publicado"
      ? "success"
      : status === "Programado"
      ? "warning"
      : status === "Bloqueado-admin"
      ? "error"
      : "default";

  return <Chip size="small" label={status} color={color} sx={sx} />;
}
