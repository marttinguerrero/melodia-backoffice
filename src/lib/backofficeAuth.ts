// src/lib/backofficeAuth.ts  (o el mismo archivo donde ya tenés este código)

export type BackofficeUser = {
  id: number;
  username: string;
  email: string;
  created_at?: string;
  updated_at?: string;
};

type LoginResp = { message: string; user: BackofficeUser; token: string };
type CreateResp = { message: string; user: BackofficeUser };

const BASE = "/api/go";

// Util simple para setear cookies desde el navegador
function setCookie(name: string, value: string, maxAgeSeconds: number): void {
  const secure = location.protocol === "https:" ? "Secure; " : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax; ${secure}`;
}

// Login: ahora guarda el token en cookie bo_token
export async function loginBackoffice(email: string, password: string): Promise<BackofficeUser> {
  const res = await fetch(`${BASE}/backoffice/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`Login failed (${res.status})`);

  const data = (await res.json()) as LoginResp;

  // Guarda el token (para que el proxy lo pueda leer e inyectar)
  // 8 horas por defecto; si tu JWT dura menos, podés bajar este valor.
  setCookie("bo_token", data.token, 60 * 60 * 8);

  // Guarda también el usuario (ya lo venías usando)
  setCookie("bo_user", JSON.stringify(data.user), 60 * 60 * 8);

  return data.user;
}

export async function createBackofficeUser(
  username: string,
  email: string,
  password: string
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
