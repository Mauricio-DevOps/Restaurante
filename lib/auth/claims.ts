import { isAppRole, type AppRole } from "@/lib/auth/types";

type AppMetadataContainer = {
  app_metadata?: Record<string, unknown> | null;
  role?: unknown;
};

function parseRole(value: unknown): AppRole | null {
  return isAppRole(value) ? value : null;
}

export function getRoleFromClaims(
  claims: Record<string, unknown> | null | undefined,
): AppRole | null {
  if (!claims) {
    return null;
  }

  const directRole = parseRole(claims.role);
  if (directRole) {
    return directRole;
  }

  const appMetadata = claims.app_metadata;
  if (appMetadata && typeof appMetadata === "object") {
    return parseRole((appMetadata as Record<string, unknown>).role);
  }

  return null;
}

export function getRoleFromMetadata(
  input: AppMetadataContainer | null | undefined,
): AppRole | null {
  if (!input) {
    return null;
  }

  const directRole = parseRole(input.role);
  if (directRole) {
    return directRole;
  }

  if (input.app_metadata && typeof input.app_metadata === "object") {
    return parseRole((input.app_metadata as Record<string, unknown>).role);
  }

  return null;
}

