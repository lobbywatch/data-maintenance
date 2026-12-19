import { css, Style } from "hono/css";
import type { Paginated } from "../lwdata/index.ts";
import { Fragment } from "hono/jsx/jsx-runtime";
import { t } from "../i18n.ts";

type Props = {
  url: URL;
  paginated: Paginated;
};

const style = (
  <Style>{css`
    nav.paginator {
      display: flex;
      gap: var(--lw-space-s);
      margin-block-start: var(--lw-space-s);
    }
  `}</Style>
);

export function Paginator({ url, paginated }: Props) {
  const prevUrl = new URL(url);
  if (paginated.hasPrevious) {
    prevUrl.searchParams.set("page", String(paginated.page - 1));
  }
  const nextUrl = new URL(url);
  if (paginated.hasNext) {
    nextUrl.searchParams.set("page", String(paginated.page + 1));
  }
  return (
    <Fragment>
      {style}
      <nav class="paginator">
        {paginated.hasPrevious && (
          <a href={prevUrl.href}>{t("paginator_previous_label")}</a>
        )}
        {paginated.hasNext && (
          <a href={nextUrl.href}>{t("paginator_next_label")}</a>
        )}
      </nav>
    </Fragment>
  );
}
