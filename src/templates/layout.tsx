import type { JSX } from "hono/jsx/jsx-runtime";
import type { SupportedLocale } from "../i18n.ts";
import { html } from "hono/html";
import type { HtmlEscapedString } from "hono/utils/html";

export function Layout({
  lang,
  headChildren,
  contentChildren,
}: {
  lang: SupportedLocale;
  headChildren?: JSX.Element[] | HtmlEscapedString | Promise<HtmlEscapedString>;
  contentChildren:
    JSX.Element[] | HtmlEscapedString | Promise<HtmlEscapedString>;
}) {
  return html`<html lang=${lang}>
    <head>
      <title>Lobbywatch Datenpflege</title>
      <meta name="viewport" content="width=device-width" />
      <link rel="stylesheet" href="/static/style.css" />
      ${headChildren}
    </head>
    <body>
      ${contentChildren}
    </body>
  </html>`;
}
