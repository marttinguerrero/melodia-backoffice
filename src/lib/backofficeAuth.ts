// src/lib/backofficeAuth.ts  (o donde tengas tu login)
export type BackofficeUser = {
  id: number; username: string; email: string; created_at?: string; updated_at?: string;
};
type CreateResp = { message: string; user: BackofficeUser };

const BASE = "/api/go";



type LoginOk = { message: "ok"; user: BackofficeUser };

export async function loginBackoffice(email: string, password: string): Promise<BackofficeUser> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const raw = await res.clone().text(); // 👈 ver qué devuelve el endpoint
  console.log("[login][client] raw response:", raw);

  if (!res.ok) throw new Error(raw || `Login failed (${res.status})`);

  const data = JSON.parse(raw) as LoginOk;
  console.log("[login][client] parsed user:", data.user);
  console.log("[login][client] document.cookie:", document.cookie); // 👈 debería incluir bo_token y bo_user

  return data.user;
}

export async function logoutBackoffice(): Promise<void> {
  const res = await fetch("/api/auth/logout", { method: "POST" });
  console.log("[logout][client] status:", res.status);
  console.log("[logout][client] document.cookie (post):", document.cookie);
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
