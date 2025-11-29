"use client";

import { useRouter } from "next/navigation";
import { Button } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";

export default function BackToMenuButton() {
  const router = useRouter();

  return (
    <Button
      onClick={() => router.push("/")}
      startIcon={<ArrowBackRoundedIcon />}
      variant="text"
      size="small"
      sx={{ textTransform: "none", color: "primary.main", px: 0 }}
    >
      Volver
    </Button>
  );
}
