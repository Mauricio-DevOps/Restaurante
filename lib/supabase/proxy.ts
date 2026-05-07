import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getRoleFromClaims } from "@/lib/auth/claims";
import {
  getDashboardPathForRole,
  getRequiredRoleForPath,
} from "@/lib/auth/routing";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

function buildRedirect(request: NextRequest, pathname: string, nextPath?: string) {
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = pathname;
  redirectUrl.search = "";

  if (nextPath) {
    redirectUrl.searchParams.set("next", nextPath);
  }

  return NextResponse.redirect(redirectUrl);
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/api/public/") || pathname.startsWith("/cardapio/")) {
    return NextResponse.next({
      request: {
        headers: request.headers,
      },
    });
  }

  const { url, publishableKey } = getSupabasePublicEnv();
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const claimsResult = await supabase.auth.getClaims();
  const claims = claimsResult.data?.claims ?? null;
  const requiredRole = getRequiredRoleForPath(pathname);
  const role = getRoleFromClaims(claims as Record<string, unknown> | null);
  const hasSession = Boolean(claims?.sub);

  if (!hasSession && requiredRole) {
    const nextPath = `${pathname}${request.nextUrl.search}`;
    return buildRedirect(request, "/login", nextPath);
  }

  if (hasSession && pathname === "/login" && role) {
    return buildRedirect(request, getDashboardPathForRole(role));
  }

  if (hasSession && requiredRole && role && requiredRole !== role) {
    return buildRedirect(request, getDashboardPathForRole(role));
  }

  return response;
}
