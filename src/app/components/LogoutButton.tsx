// src/components/LogoutButton.tsx
"use client";

import { useRouter } from "next/navigation";
import { Button } from "@mui/material";

export default function LogoutButton({ size = "small" as const }) {
  const router = useRouter();

  async function logout() {
    try {
      await fetch("/api/session", { method: "DELETE" });
    } finally {
      router.push("/login");
    }
  }

  return (
    <Button onClick={logout} variant="outlined" size={size}>
      Cerrar sesión
    </Button>
  );
}
