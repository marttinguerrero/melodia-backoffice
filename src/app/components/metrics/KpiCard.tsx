"use client";
import { Card, CardContent, Stack, Typography, Box } from "@mui/material";
import Sparkline from "./Sparkline";

export function KpiCard({
  title,
  value,
  subtitle,
  spark,
  onClick,
}: {
  title: string;
  value: number;
  subtitle?: string;
  spark?: number[];
  onClick?: () => void;
}) {
  return (
    <Card
      variant="outlined"
      onClick={onClick}
      sx={{ width: "100%", cursor: onClick ? "pointer" : "default", "&:hover": { boxShadow: onClick ? 2 : 0 } }}
    >
      <CardContent>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
          <Box sx={{ minWidth: 220 }}>
            <Typography variant="subtitle2" color="text.secondary">{title}</Typography>
            <Typography variant="h3" sx={{ fontWeight: 650 }}>{value}</Typography>
            {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
          </Box>
          {spark && (
            <Box sx={{ flex: 1 }}>
              <Sparkline values={spark} />
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
