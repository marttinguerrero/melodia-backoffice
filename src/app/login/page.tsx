"use client";

import { Suspense } from "react";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { loginBackoffice } from "@/lib/backofficeAuth";

// Evita el prerender y el error con CSR bail-out cuando hay search params
export const dynamic = "force-dynamic";

export default function LoginPage() {
  // 👇 Next 15 exige un Suspense boundary cuando se usa useSearchParams()
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginScreen />
    </Suspense>
  );
}

function LoginFallback() {
  return (
    <main style={{ maxWidth: 420, margin: "64px auto", fontFamily: "system-ui" }}>
      <h1>Iniciar sesión</h1>
      <p>Cargando…</p>
    </main>
  );
}

function LoginScreen() {
  const router = useRouter();
  const sp = useSearchParams(); // <- seguro dentro de Suspense
  const next = sp.get("next") || "/admin/users";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      console.log("[login][ui] submitting with:", { email });
      const user = await loginBackoffice(email, password);
      console.log("[login][ui] OK, user:", user);
      router.replace(next);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Login failed";
      console.error("[login][ui] error:", msg);
      setErr(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 420, margin: "64px auto", fontFamily: "system-ui" }}>
      <h1>Iniciar sesión</h1>
      <form onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
            style={{ width: "100%", padding: 8 }}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            style={{ width: "100%", padding: 8 }}
          />
        </label>
        <button disabled={busy} type="submit" style={{ padding: 10 }}>
          {busy ? "Ingresando..." : "Ingresar"}
        </button>
        {err && <p style={{ color: "crimson" }}>{err}</p>}
      </form>
    </main>
  );
}
