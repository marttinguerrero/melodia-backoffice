// src/lib/goApi.ts
const API_BASE = "/api/go";

export type UserStatus = "active" | "blocked";

export type BackofficeUser = {
  id: string; // UUID en tu API
  email: string;
  first_name: string;
  last_name: string;
  username: string;
  is_artist: boolean;
  status: UserStatus;
  created_at: string;
  updated_at: string;
  last_login?: string | null;
};

type ListUsersResponse = { count: number; result: BackofficeUser[] };
type GetUserResponse = { result: BackofficeUser };
type MutateUserResponse = { message: string; user: BackofficeUser };

async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;

  const isServer = typeof window === "undefined";

  // Armamos headers base
  const headersInit: Record<string, string> = {
    "content-type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };

  if (isServer) {
    // SSR/RSC: pasamos la cookie del request entrante para que el proxy
    // /api/go pueda leer bo_token y armar Authorization.
    const { headers } = await import("next/headers");
    const h = await headers(); // <-- IMPORTANTE: await
    const cookie = h.get("cookie");
    if (cookie) headersInit.cookie = cookie;
  }

  // En el navegador mandamos credenciales para que viaje la cookie bo_token
  const reqInit: RequestInit = {
    cache: "no-store",
    ...init,
    headers: headersInit,
    ...(isServer ? {} : { credentials: "include" }),
  };

  const res = await fetch(url, reqInit);

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`HTTP ${res.status} ${res.statusText} • ${txt}`);
    // opcional: podrías mapear 401 a una redirección al login aquí
  }

  return res.json() as Promise<T>;
}

// ==== Funciones de API ====

export async function fetchUsers(): Promise<BackofficeUser[]> {
  const json = await http<ListUsersResponse>("/users");
  return json.result;
}

export async function getUser(id: string): Promise<BackofficeUser> {
  const json = await http<GetUserResponse>(`/users/${id}`);
  return json.result;
}

export function isBlocked(u: BackofficeUser): boolean {
  return (u.status ?? "active").toLowerCase() === "blocked";
}

export async function updateUserStatus(
  id: string,
  status: UserStatus
): Promise<BackofficeUser> {
  const json = await http<MutateUserResponse>(`/users/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return json.user;
}

export type CreateUserInput = {
  email: string;
  first_name: string;
  last_name: string;
  username: string;
  password: string;
  is_artist: boolean;
};

export async function createUser(input: CreateUserInput): Promise<BackofficeUser> {
  const json = await http<MutateUserResponse>("/users", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return json.user;
}
