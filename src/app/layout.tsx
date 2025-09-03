import type { Metadata } from "next";
import { CssBaseline } from "@mui/material";
import "./globals.css";

export const metadata: Metadata = {
  title: "Melodia Backoffice",
  description: "Backoffice admin",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <CssBaseline />
        {children}
      </body>
    </html>
  );
}
