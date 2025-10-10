export type BackofficeUser = {
    id: number;
    username: string;
    email: string;
    created_at?: string;
    updated_at?: string;
  };
  
  type LoginResp = { message: string; user: BackofficeUser };
  type CreateResp = { message: string; user: BackofficeUser };
  
  const BASE = "/api/go";
  
  export async function loginBackoffice(email: string, password: string): Promise<BackofficeUser> {
    const res = await fetch(`${BASE}/backoffice/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error(`Login failed (${res.status})`);
    const data = (await res.json()) as LoginResp;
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
  