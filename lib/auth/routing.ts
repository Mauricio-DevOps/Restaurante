import type { AppRole } from "@/lib/auth/types";

const PROTECTED_AREAS: Record<AppRole, string> = {
  MASTER: "/master",
  ADMIN_RESTAURANTE: "/restaurante",
  GARCOM: "/garcom",
};

export function getDashboardPathForRole(role: AppRole): string {
  return PROTECTED_AREAS[role];
}

export function getRequiredRoleForPath(pathname: string): AppRole | null {
  return (
    (Object.entries(PROTECTED_AREAS).find(([, basePath]) =>
      pathname === basePath || pathname.startsWith(`${basePath}/`),
    )?.[0] as AppRole | undefined) ?? null
  );
}

export function canRoleAccessPath(role: AppRole, pathname: string): boolean {
  const requiredRole = getRequiredRoleForPath(pathname);
  return requiredRole ? requiredRole === role : true;
}

export function sanitizeNextPath(nextPath: string | null | undefined): string | null {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return null;
  }

  if (nextPath === "/login") {
    return null;
  }

  return nextPath;
}

export function getPostLoginRedirect(
  role: AppRole,
  nextPath: string | null | undefined,
): string {
  const safePath = sanitizeNextPath(nextPath);

  if (safePath && canRoleAccessPath(role, safePath)) {
    return safePath;
  }

  return getDashboardPathForRole(role);
}

