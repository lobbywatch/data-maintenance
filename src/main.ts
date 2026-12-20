import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { compress } from "hono/compress";
import { contextStorage } from "hono/context-storage";
import { defineHandler } from "hono/handler";
import { html } from "hono/html";
import { HTTPException } from "hono/http-exception";
import { jsxRenderer } from "hono/jsx-renderer";
import { languageDetector } from "hono/language";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { currentUser, logout, needsAuth, setupAuth } from "./auth.ts";
import { parseConfig } from "./config.ts";
import { feedbackHandlers } from "./feedback/handlers.ts";
import { createPersister } from "./feedback/persistence.ts";
import { fallbackLocale, getLanguage, supportedLocales, t } from "./i18n.ts";
import { createLogger } from "./log.ts";
import { Layout } from "./templates/layout.tsx";
import { LoggedInLayout } from "./templates/loggedInLayout.tsx";

parseConfig();
createPersister();

const log = createLogger("main");
const app = new Hono();

app.onError((err, c) => {
  console.error(err);
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  log.error("uncaught exception", { err });
  return c.text("Internal Server Error", 500);
});

setupAuth(app);

app.use(logger());
app.use(secureHeaders());
app.use(contextStorage());
app.use(jsxRenderer());
app.use(compress());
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
app.use("/static/*", serveStatic({ root: fileURLToPath(new URL("..", import.meta.url)) }));
app.use("/assets/*", serveStatic({ root: fileURLToPath(new URL("../static", import.meta.url)) }));
app.use("/ui/*", serveStatic({ root: fileURLToPath(new URL(".", import.meta.url)) }));

app.get(
  "/",
  defineHandler(needsAuth(), (c) => c.redirect("/de")),
);

app.get(
  "/:lng",
  defineHandler(needsAuth(), async (c) => {
    const user = await currentUser(c);
    return c.html(
      LoggedInLayout({
        language: getLanguage(c),
        children: html`<p>${user.email}</p>`,
      }),
    );
  }),
);

app.get(
  "/:lng/logout",
  defineHandler(needsAuth(), async (c) => {
    await logout(c);
    return c.html(
      Layout({
        lang: getLanguage(c),
        contentChildren: html`<a href="/">${t("logout_loginAgain_text")}</a>`,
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
  (info) => {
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
