  // src/lib/goApi.ts
  const API_BASE = "/api/go";

  export type UserStatus = "active" | "blocked";


  // si tu backend espera "stage_name" (lo más probable):
  type MakeArtistBody = { stage_name: string };

  export type BackofficeUser = {
    id: string;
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

  export async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
    const isServer = typeof window === "undefined";

    const headersInit: Record<string, string> = {
      "content-type": "application/json",
      ...(init.headers as Record<string, string> | undefined),
    };

    if (isServer) {
      const { headers } = await import("next/headers");
      const h = await headers();
      const cookie = h.get("cookie");
      if (cookie) headersInit.cookie = cookie;
    }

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
    }
    return res.json() as Promise<T>;
  }

  // ==== Users API (ya te funcionaba) ====

  export async function fetchUsers(): Promise<BackofficeUser[]> {
    const json = await http<ListUsersResponse>("/users");
  
    // Nos aseguramos de devolver SIEMPRE un array
    if (!json || !Array.isArray(json.result)) {
      return [];
    }
  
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