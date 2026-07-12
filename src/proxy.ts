import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { resolveAuthRedirect } from "@/lib/auth-guard";

export default auth((req) => {
  const redirectPath = resolveAuthRedirect(
    { isAuthenticated: !!req.auth, role: req.auth?.user?.role },
    req.nextUrl.pathname,
  );
  if (redirectPath) {
    return NextResponse.redirect(new URL(redirectPath, req.nextUrl));
  }
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
