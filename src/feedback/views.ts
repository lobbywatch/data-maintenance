import { render } from "@lit-labs/ssr";
import { html, nothing, type HTMLTemplateResult, type TemplateResult } from "lit-html";
import type { Interest, Person } from "../lwdata/schema.ts";
import type { Versioned } from "./persistence.ts";
import type { FeedbackRequest } from "./schema.ts";
import { collectResult } from "@lit-labs/ssr/lib/render-result.js";
import i18next from "i18next";

function layout(
  lang: "de" | "fr",
  head: HTMLTemplateResult | typeof nothing,
  content: HTMLTemplateResult,
): HTMLTemplateResult {
  return `<!doctype html>
    <html>
      <head>
        <title>Lobbywatch Datenpflege</title>
        <meta name="viewport" content="width=device-width" />
        <link rel="stylesheet" href="/style.css" />
        ${head}
      </head>
      <body>
      ${content}
      </body>
    </html>`;
}

function loggedInLayout(
lang: string, head: TemplateResult, view: TemplateResult ,
): HTMLTemplateResult {
  return layout(
    lang,
    head,
    html`<div class="wrapper">
      <nav class="main-nav">
        <ul>
          <li>
            <a href=${`/${lang}/feedback"`}>${i18next.t("navTitle_feedback")}</a>
          </li>
          <li>
            <a href="/logout">${i18next.t("navTitle_logout")}</a>
          </li>
        </ul>
      </nav>
      <main class="content">${view}</main>
    </div>`
  );
}

export function ViewFeedback(
  lang: "de" | "fr",
  request: Versioned<FeedbackRequest>,
  interests: { memberships: Array<Interest>; mandates: Array<Interest> },
  person: Person,
): Promise<string> {
  const view = html`<h1>test</h1>`;
  const head=html`<style>
    tr:has(td.ok) {
      background-color: #93ce7c;
    }
    tr:has(td.wrong) {
      background-color: #ff8989;
    }
    th.limited {
      max-width: 5%;
    }
  </style>`
  return collectResult(render(loggedInLayout(lang,head, view)));
}
