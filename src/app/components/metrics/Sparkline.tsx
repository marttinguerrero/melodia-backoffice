"use client";
import { Box } from "@mui/material";

export default function Sparkline({ values }: { values: number[] }) {
  const height = 44;
  if (!values?.length) return <Box sx={{ height }} />;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(1, max - min);

  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * 100;
    const y = height - ((v - min) / range) * height;
    return `${x},${y}`;
  });

  return (
    <svg width="100%" height={height} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
      <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={pts.join(" ")} />
    </svg>
  );
}
