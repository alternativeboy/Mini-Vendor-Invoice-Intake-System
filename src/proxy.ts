import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { resolveAuthRedirect } from "@/lib/auth-guard";
import { DEFAULT_DEMO_PERSONA_ID, DEMO_PERSONA_COOKIE, roleForDemoPersonaId } from "@/lib/demo-personas";

export default auth((req) => {
  const hasRealSession = !!req.auth;
  const requiresRealAuth = req.nextUrl.searchParams.get("auth") === "true";

  // Middleware runs on the edge and can't hit the DB — the demo persona's
  // role comes straight from the static roster (no lookup needed), while a
  // real session's role already lives in its JWT.
  const role =
    req.auth?.user?.role ??
    roleForDemoPersonaId(req.cookies.get(DEMO_PERSONA_COOKIE)?.value ?? DEFAULT_DEMO_PERSONA_ID) ??
    "vendor";

  const redirectPath = resolveAuthRedirect(
    { hasRealSession, requiresRealAuth, role },
    req.nextUrl.pathname,
  );
  if (redirectPath) {
    return NextResponse.redirect(new URL(redirectPath, req.nextUrl));
  }
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
