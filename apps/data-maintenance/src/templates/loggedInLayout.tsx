import { html } from "hono/html";
import type { PropsWithChildren } from "hono/jsx";
import { type SupportedLocale, t } from "../i18n.js";
import { Layout } from "./layout.js";

export function LoggedInLayout({ language, children }: PropsWithChildren<{ language: SupportedLocale }>) {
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
