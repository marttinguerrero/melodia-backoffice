// src/lib/backofficeAuth.ts  (o donde tengas tu login)
export type BackofficeUser = {
  id: number; username: string; email: string; created_at?: string; updated_at?: string;
};
type LoginResp = { message: string; user: BackofficeUser; token: string };
type CreateResp = { message: string; user: BackofficeUser };

const BASE = "/api/go";

function setCookie(name: string, value: string, maxAgeSeconds: number): void {
  const secure = location.protocol === "https:" ? "Secure; " : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax; ${secure}`;
}

export async function loginBackoffice(email: string, password: string): Promise<BackofficeUser> {
  const res = await fetch(`${BASE}/backoffice/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`Login failed (${res.status})`);
  const data = (await res.json()) as LoginResp;

  console.log("[login] respuesta recibida:", data);

  // 🔐 guardar token para que el proxy lo inyecte
  setCookie("bo_token", data.token, 60 * 60 * 8);
  // (si ya usabas bo_user, lo mantenemos)
  setCookie("bo_user", JSON.stringify(data.user), 60 * 60 * 8);

  // Debug en el cliente (lo ves en la consola del navegador)
  console.log("[login] bo_token seteado (prefijo):", data.token.slice(0, 16) + "…");

  return data.user;
}

export async function createBackofficeUser(
  username: string, email: string, password: string
): Promise<BackofficeUser> {
  const res = await fetch(`${BASE}/backoffice/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ username, email, password }),
  });
  if (!res.ok) throw new Error(`Create failed (${res.status})`);
  const data = (await res.json()) as CreateResp;
  return data.user;
}
