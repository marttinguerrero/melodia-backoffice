import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST() {
  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  const base = {
    httpOnly: false,
    sameSite: "lax" as const,
    secure,
    path: "/",
  };

  jar.set("bo_token", "", { ...base, maxAge: 0 });
  jar.set("bo_user", "", { ...base, maxAge: 0 });

  return NextResponse.json({ message: "logged_out" });
}
