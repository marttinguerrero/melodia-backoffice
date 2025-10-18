import { NextResponse } from "next/server";
const COOKIE_NAME = "bo_token";

export const runtime = "nodejs";

export async function POST() {
  const res = NextResponse.json({ message: "Logged out" });
  res.cookies.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
}
