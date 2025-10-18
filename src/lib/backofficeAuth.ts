// /src/lib/backofficeAuth.ts
export type BackofficeUser = {
  id: number;
  username: string;
  email: string;
  created_at?: string;
  updated_at?: string;
};

type LoginResp = { message: string; user: BackofficeUser; token?: string };
type CreateResp = { message: string; user: BackofficeUser };

const BASE = "/api/go";

/** Guarda el JWT en cookie no-HttpOnly (suficiente para tu entrega actual). */
function setTokenCookie(token: string): void {
  const maxAge = 60 * 60 * 8; // 8h
  const secure = typeof window !== "undefined" && window.location.protocol === "https:";
  const attrs = [`Path=/`, `Max-Age=${maxAge}`, `SameSite=Lax`];
  if (secure) attrs.push("Secure");
  document.cookie = `bo_token=${encodeURIComponent(token)}; ${attrs.join("; ")}`;
}

/** Borra la cookie bo_token (logout). */
export function clearTokenCookie(): void {
  document.cookie = `bo_token=; Path=/; Max-Age=0; SameSite=Lax`;
}

export async function loginBackoffice(email: string, password: string): Promise<BackofficeUser> {
  const res = await fetch(`${BASE}/backoffice/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new Error(`Login failed (${res.status})`);
  }
  const data = (await res.json()) as LoginResp;

  // Si el backend devolvió token, lo guardamos en cookie para que el proxy lo inyecte.
  if (typeof window !== "undefined" && data.token && data.token.length > 0) {
    setTokenCookie(data.token);
    // Log útil en cliente (solo prefijo del token)
    // eslint-disable-next-line no-console
    console.log("[login] token prefix:", data.token.slice(0, 12));
  }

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
