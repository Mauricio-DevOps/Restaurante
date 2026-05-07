import assert from "node:assert/strict";
import test from "node:test";

import {
  canRoleAccessPath,
  getDashboardPathForRole,
  getPostLoginRedirect,
  getRequiredRoleForPath,
  sanitizeNextPath,
} from "../lib/auth/routing.ts";

test("maps roles to dashboard base paths", () => {
  assert.equal(getDashboardPathForRole("MASTER"), "/master");
  assert.equal(getDashboardPathForRole("ADMIN_RESTAURANTE"), "/restaurante");
  assert.equal(getDashboardPathForRole("GARCOM"), "/garcom");
});

test("detects protected routes by prefix", () => {
  assert.equal(getRequiredRoleForPath("/master"), "MASTER");
  assert.equal(
    getRequiredRoleForPath("/restaurante/configuracoes"),
    "ADMIN_RESTAURANTE",
  );
  assert.equal(getRequiredRoleForPath("/garcom/pedidos"), "GARCOM");
  assert.equal(getRequiredRoleForPath("/cardapio/abc"), null);
});

test("only accepts internal relative next paths", () => {
  assert.equal(sanitizeNextPath("/master"), "/master");
  assert.equal(sanitizeNextPath("//malicioso"), null);
  assert.equal(sanitizeNextPath("https://externo.com"), null);
  assert.equal(sanitizeNextPath("/login"), null);
});

test("redirects to the requested path only when the role can access it", () => {
  assert.equal(getPostLoginRedirect("MASTER", "/master"), "/master");
  assert.equal(
    getPostLoginRedirect("GARCOM", "/garcom/notificacoes"),
    "/garcom/notificacoes",
  );
  assert.equal(getPostLoginRedirect("GARCOM", "/master"), "/garcom");
});

test("checks route access by role", () => {
  assert.equal(canRoleAccessPath("MASTER", "/master"), true);
  assert.equal(canRoleAccessPath("MASTER", "/garcom"), false);
  assert.equal(canRoleAccessPath("GARCOM", "/cardapio/qualquer"), true);
});
