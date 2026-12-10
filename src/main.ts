import { randomBytes } from "node:crypto";
import { secureHeaders } from "hono/secure-headers";
import { Hono } from "hono";
import { languageDetector } from "hono/language";
import { fallbackLocale, getLanguage, supportedLocales } from "./i18n.ts";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { LoggedInLayout } from "./templates/loggedInLayout.tsx";
import { logger } from "hono/logger";
import { serveStatic } from "@hono/node-server/serve-static";
import { jsxRenderer } from "hono/jsx-renderer";
import { contextStorage } from "hono/context-storage";
import { feedbackHandlers } from "./feedback/handlers.ts";
import { defineHandler } from "hono/handler";

const app = new Hono();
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

// app.use(
//   auth({
//     issuerBaseURL: get("oidc_server"),
//     baseURL: get("base_url"),
//     clientID: get("oidc_client_id"),
//     secret: randomBytes(64).toString("hex"),
//     idpLogout: false,
//   }),
// );
//

app.get(
  "/",
  defineHandler(function (c) {
    return c.redirect("/de");
  }),
);

app.get(
  "/:lng",
  defineHandler(async function (c) {
    return c.html(
      LoggedInLayout({
        language: getLanguage(c),
      }),
    );
  }),
);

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
