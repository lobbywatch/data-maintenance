import {
  getAuth,
  initOidcAuthMiddleware,
  oidcAuthMiddleware,
  revokeSession,
  setClientAuth,
} from "@hono/oidc-auth";

import { config } from "./config.ts";
import { ClientSecretPost } from "oauth4webapi";
import { defineMiddleware } from "hono/handler";
import type { Context, Hono } from "hono";

export function setupAuth(app: Hono) {
  app.use(
    initOidcAuthMiddleware({
      OIDC_AUTH_EXTERNAL_URL: config().base_url,
      OIDC_ISSUER: config().oidc_server,
      OIDC_CLIENT_ID: config().oidc_client_id,
      OIDC_CLIENT_SECRET: config().oidc_client_secret,
      OIDC_AUTH_SECRET: config().oidc_auth_secret,
      // TODO uncomment if https://github.com/honojs/middleware/pull/2323#issuecomment-7702838179 is accepted and published
      // OIDC_PUBLIC_PATHS: "^/.*/feedback/.*/form$,^/ui/.*,^/static/.*,^/assets/.*",
    }),
  );

  app.use(
    defineMiddleware(function (c, next) {
      // Infomaniak's token endpoint does not accept Basic auth
      // https://github.com/honojs/middleware/blob/main/packages/oidc-auth/README.md#client-authentication-method
      setClientAuth(c, ClientSecretPost(config().oidc_client_secret));
      return next();
    }),
  );
}

export function needsAuth() {
  return oidcAuthMiddleware();
}

export async function logout(c: Context) {
  return revokeSession(c);
}

export type User = {
  email: string;
};

export async function currentUser(c: Context): Promise<User> {
  const auth = await getAuth(c);
  if (!auth?.email) {
    throw new Error("no active user or user without email address");
  }
  return { email: auth?.email };
}
