import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PUBLIC_PATHS = [
  "/login",
  "/api",
  "/_next",
  "/favicon.ico",
  "/user", // deja pasar pantallas de reset de contraseña si las tenés
];

export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const { pathname } = url;

  // Dejar pasar paths públicos
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const session = req.cookies.get("bo_user")?.value;

  // Proteger raíz "/" y todo "/admin"
  const needsAuth = pathname === "/" || pathname.startsWith("/admin");
  if (needsAuth && !session) {
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Si ya está logueado y pide /login, mandarlo al dashboard
  if (session && pathname === "/login") {
    url.pathname = "/admin/users";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|api|favicon.ico).*)"],
};
