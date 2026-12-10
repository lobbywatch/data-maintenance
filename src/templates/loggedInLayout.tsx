import type { PropsWithChildren } from "hono/jsx";
import { t, type SupportedLocale } from "../i18n.ts";
import { html } from "hono/html";
import { Layout } from "./layout.tsx";

export function LoggedInLayout({
  language,
  children,
}: PropsWithChildren<{ language: SupportedLocale }>) {
  return Layout({
    lang: language,
    contentChildren: html`<div class="wrapper">
      <nav class="main-nav">
        <ul>
          <li>
            <a href="/${language}/feedback">${t("navTitle_feedback")}</a>
          </li>
          <li>
            <a href="${language}/logout">${t("navTitle_logout")}</a>
          </li>
        </ul>
      </nav>
      <main class="content">${children}</main>
    </div>`,
  });
}
