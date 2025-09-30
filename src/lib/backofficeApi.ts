// src/lib/backofficeApi.ts
const API_BASE = "/api/go";

export type UserStatus = "active" | "blocked";

export type BackofficeUser = {
  id: number;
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
  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`HTTP ${res.status} ${res.statusText} • ${txt}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchUsers(): Promise<BackofficeUser[]> {
  const json = await http<ListUsersResponse>("/users");
  return json.result;
}

export async function getUser(id: number): Promise<BackofficeUser> {
  const json = await http<GetUserResponse>(`/users/${id}`);
  return json.result;
}

// Alias por si lo estabas importando como fetchUser en compilaciones previas
export { getUser as fetchUser };

export function isBlocked(u: BackofficeUser): boolean {
  return (u.status ?? "active").toLowerCase() === "blocked";
}

export async function updateUserStatus(
  id: number,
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
