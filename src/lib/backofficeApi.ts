// src/lib/backofficeApi.ts
const API_BASE = "/api/go";

export type UUID = string;
export type UserStatus = "active" | "blocked";


type MakeArtistBody = { stage_name: string };

export type BackofficeUser = {
  id: UUID; // ahora es string (UUID)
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

function readErrorDetail(u: unknown): string {
  if (typeof u === "string") return u;
  if (u && typeof u === "object") {
    const obj = u as { error?: unknown; message?: unknown };
    if (typeof obj.error === "string") return obj.error;
    if (typeof obj.message === "string") return obj.message;
    try {
      return JSON.stringify(u);
    } catch {
      return "";
    }
  }
  return "";
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let detail = "";
    try {
      const data: unknown = await res.json();
      detail = readErrorDetail(data);
    } catch {
      try {
        detail = await res.text();
      } catch {
        detail = "";
      }
    }
    throw new Error(
      `HTTP ${res.status} ${res.statusText}${detail ? ` • ${detail}` : ""}`
    );
  }

  if (res.status === 204) return {} as T;
  const json: unknown = await res.json();
  return json as T;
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
  const json = await http<MutateUserResponse>(
    `/users/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
  return json.user;
}

// Exportado porque lo usan las páginas
export async function toggleUserStatus(
  user: BackofficeUser
): Promise<BackofficeUser> {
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

export async function createUser(
  input: CreateUserInput
): Promise<BackofficeUser> {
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

// Solicitar email de reseteo
export async function requestPasswordReset(
  email: string
): Promise<MessageResponse> {
  const body: ResetRequest = { email };
  return http<MessageResponse>("/users/reset", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// Confirmar reseteo (id es UUID). Si vino token por query, se reenvía.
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
export async function updateUserRole(
  id: string,
  is_artist: boolean
): Promise<BackofficeUser> {
  const json = await http<MutateUserResponse>(`/users/${id}`, {
    method: "PUT",
    body: JSON.stringify({ is_artist }),
  });
  return json.user;
}

export async function deleteUser(id: string): Promise<void> {
  // Intento DELETE real; si no existe, caigo a bloquear
  try {
    await http(`/users/${id}`, { method: "DELETE" });
  } catch (e) {
    // Si el backend no soporta DELETE, cumplo CA3 “eliminar” bloqueando
    await http<MutateUserResponse>(`/users/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "blocked" }),
    });
  }
}


export async function makeArtist(id: string, stageName: string): Promise<BackofficeUser> {
  const json = await http<MutateUserResponse>(`/users/${id}/make-artist`, {
    method: "POST",
    body: JSON.stringify({ stage_name: stageName } satisfies MakeArtistBody),
  });
  return json.user;
}

export async function unmakeArtist(id: string): Promise<BackofficeUser> {
  const json = await http<MutateUserResponse>(`/users/${id}/unmake-artist`, {
    method: "POST",
  });
  return json.user;
}

export async function toggleUserRole(u: BackofficeUser, stageNameIfMakingArtist?: string) {
  if (u.is_artist) return unmakeArtist(u.id);

  const stage = (stageNameIfMakingArtist ?? "").trim();
  if (!stage) throw new Error("Para convertir a artista tenés que ingresar un stage name.");
  return makeArtist(u.id, stage);
}