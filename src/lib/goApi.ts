const GO = process.env.NEXT_PUBLIC_GO_API_BASE || process.env.GO_API_BASE || "";

export type BackofficeUser = {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: string;
  status: "active" | "blocked" | string;
  created_at?: string;
  updated_at?: string | null;
};

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`/api/go${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    cache: "no-store",
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const j = await res.json();
      msg = j?.error || j?.message || msg;
    } catch {}
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  return res.json();
}

export async function fetchGoUsers(): Promise<BackofficeUser[]> {
  const json = await api(`/users`);
  // Ajustá si tu proxy envuelve distinto
  return Array.isArray(json) ? json : json?.users || [];
}

export async function updateUserStatus(
  id: string,
  status: "active" | "blocked",
): Promise<void> {
  await api(`/users/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
