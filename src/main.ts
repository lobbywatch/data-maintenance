import { secureHeaders } from "hono/secure-headers";
import { Hono } from "hono";
import { languageDetector } from "hono/language";
import { fallbackLocale, getLanguage, supportedLocales, t } from "./i18n.ts";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { LoggedInLayout } from "./templates/loggedInLayout.tsx";
import { logger } from "hono/logger";
import { serveStatic } from "@hono/node-server/serve-static";
import { jsxRenderer } from "hono/jsx-renderer";
import { contextStorage } from "hono/context-storage";
import { feedbackHandlers } from "./feedback/handlers.ts";
import { defineHandler, defineMiddleware } from "hono/handler";
import {
  getAuth,
  initOidcAuthMiddleware,
  oidcAuthMiddleware,
  revokeSession,
  setClientAuth,
} from "@hono/oidc-auth";
import { get } from "./config.ts";
import { ClientSecretPost } from "oauth4webapi";
import { html } from "hono/html";
import { Layout } from "./templates/layout.tsx";
import { HTTPException } from "hono/http-exception";
import { createLogger } from "./log.ts";

const log = createLogger(import.meta.filename);
const app = new Hono();

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  log.error("uncaught exception", { err });
  return c.text("Internal Server Error", 500);
});

app.use(
  // @ts-expect-error type-level incompatabilities between @hono/oidc-auth and hono v5
  initOidcAuthMiddleware({
    OIDC_AUTH_EXTERNAL_URL: get("base_url"),
    OIDC_ISSUER: get("oidc_server"),
    OIDC_CLIENT_ID: get("oidc_client_id"),
    OIDC_CLIENT_SECRET: get("oidc_client_secret"),
    OIDC_AUTH_SECRET: get("oidc_auth_secret"),
    OIDC_PUBLIC_PATHS: "^/.*/feedback/.*/form$,^/ui/.*,^/static/.*,^/assets/.*",
  }),
);

app.use(
  defineMiddleware(function (c, next) {
    // Infomaniak's token endpoint does not accept Basic auth
    // https://github.com/honojs/middleware/blob/main/packages/oidc-auth/README.md#client-authentication-method
    // @ts-expect-error type-level incompatabilities between @hono/oidc-auth and hono v5
    setClientAuth(c, ClientSecretPost(get("oidc_client_secret")));
    return next();
  }),
);

// @ts-expect-error type-level incompatabilities between @hono/oidc-auth and hono v5
app.use("*", oidcAuthMiddleware());
app.use(logger());
app.use(secureHeaders());
app.use(contextStorage());
app.use(jsxRenderer());
app.use(
  languageDetector({
    // @ts-expect-error yeah, it is readonly
    supportedLanguages: supportedLocales,
    fallbackLanguage: fallbackLocale,
    order: ["path"],
  }),
);

// https://hono.dev/docs/getting-started/nodejs#serve-static-files
// TODO this sucks
app.use(
  "/static/*",
  serveStatic({ root: fileURLToPath(new URL("..", import.meta.url)) }),
);
app.use(
  "/assets/*",
  serveStatic({ root: fileURLToPath(new URL("../static", import.meta.url)) }),
);
app.use(
  "/ui/*",
  serveStatic({ root: fileURLToPath(new URL(".", import.meta.url)) }),
);

app.get(
  "/",
  defineHandler(function (c) {
    return c.redirect("/de");
  }),
);

app.get(
  "/:lng",
  defineHandler(async function (c) {
    // @ts-expect-error type-level incompatabilities between @hono/oidc-auth and hono v5
    const auth = await getAuth(c);
    return c.html(
      LoggedInLayout({
        language: getLanguage(c),
        children: html`<p>${auth?.email}</p>`,
      }),
    );
  }),
);

app.get("/:lng/logout", async (c) => {
  // @ts-expect-error type-level incompatabilities between @hono/oidc-auth and hono v5
  await revokeSession(c);
  return c.html(
    Layout({
      lang: getLanguage(c),
      contentChildren: html`<a href="/">${t("logout_loginAgain_text")}</a>`,
    }),
  );
});
app.route("/:lng/feedback", feedbackHandlers);

const server = serve(
  {
    // https://hono.dev/examples/behind-reverse-proxy
    fetch: (req) => {
      const url = new URL(req.url);
      url.protocol = req.headers.get("x-forwarded-proto") ?? url.protocol;
      return app.fetch(new Request(url, req));
    },
    port: 3000,
  },
  function (info) {
    console.log("listening on", info.port);
  },
);

process.on("SIGINT", () => {
  server.close();
  process.exit(0);
});

process.on("SIGTERM", () => {
  server.close((err) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    process.exit(0);
  });
});
