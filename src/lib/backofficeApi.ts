// /src/lib/backofficeApi.ts
const API_BASE = "/api/go";

export type UUID = string;
export type UserStatus = "active" | "blocked";

export type BackofficeUser = {
  id: UUID;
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

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;

  // Si estamos en el browser, intentamos leer bo_token y setear Authorization
  let authHeaders: Record<string, string> = {};
  if (typeof document !== "undefined") {
    const m = document.cookie.match(/(?:^|; )bo_token=([^;]+)/);
    if (m) {
      const token = decodeURIComponent(m[1]);
      authHeaders = { Authorization: `Bearer ${token}` };
    }
  }

  const res = await fetch(url, {
    cache: "no-store",
    credentials: "include", // asegura enviar cookies al proxy
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...authHeaders,
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let detail = "";
    try {
      const data = await res.json();
      detail =
        (data as { error?: string }).error ??
        (data as { message?: string }).message ??
        (typeof data === "string" ? data : JSON.stringify(data));
    } catch {
      detail = await res.text().catch(() => "");
    }
    throw new Error(`HTTP ${res.status} ${res.statusText}${detail ? ` • ${detail}` : ""}`);
  }

  if (res.status === 204) return {} as T;
  return (await res.json()) as T;
}

/* ==============================
 * Users
 * ============================== */

export async function fetchUsers(): Promise<BackofficeUser[]> {
  const json = await http<ListUsersResponse>("/users");
  return json.result;
}

export async function getUser(id: UUID): Promise<BackofficeUser> {
  const json = await http<GetUserResponse>(`/users/${encodeURIComponent(id)}`);
  return json.result;
}

// Alias por compatibilidad con imports antiguos
export { getUser as fetchUser };

export function isBlocked(u: BackofficeUser): boolean {
  return (u.status ?? "active").toLowerCase() === "blocked";
}

export async function updateUserStatus(
  id: UUID,
  status: UserStatus
): Promise<BackofficeUser> {
  const json = await http<MutateUserResponse>(`/users/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return json.user;
}

/** Toggle conveniente para las pantallas (bloquear ↔ activar). */
export async function toggleUserStatus(user: BackofficeUser): Promise<BackofficeUser> {
  const next: UserStatus = isBlocked(user) ? "active" : "blocked";
  return updateUserStatus(user.id, next);
}

/* ==============================
 * Create user (backoffice admin create)
 * ============================== */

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

/* ==============================
 * Password reset
 * ============================== */

export type MessageResponse = { message: string };

type ResetRequest = { email: string };
type ConfirmResetRequest = { password: string; token?: string };

export async function requestPasswordReset(email: string): Promise<MessageResponse> {
  return http<MessageResponse>("/users/reset", {
    method: "POST",
    body: JSON.stringify({ email } satisfies ResetRequest),
  });
}

export async function confirmPasswordReset(
  id: UUID,
  password: string,
  token?: string | null
): Promise<MessageResponse> {
  const body: ConfirmResetRequest = token ? { password, token } : { password };
  return http<MessageResponse>(`/users/reset/${encodeURIComponent(id)}/confirm`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}
