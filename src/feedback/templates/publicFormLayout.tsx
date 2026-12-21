import { css, Style } from "hono/css";
import { Fragment } from "hono/jsx/jsx-runtime";
import { t, type SupportedLocale } from "../../i18n.ts";
import type { Child } from "hono/jsx";
import { Layout } from "../../templates/layout.tsx";

const style = (
  <Style>
    {css`
      :root {
        --lw-header-height: 22vh;
        --lw-footer-height: 15vh;
        --lw-form-height: calc(100vh - var(--lw-header-height) - var(--lw-footer-height));
      }

      body {
        padding: 0;
        margin: 0;
      }

      header,
      main,
      footer {
        padding: var(--lw-space-l);
      }

      main {
        padding-block-end: 0; /* because of sticky button row */
      }

      header {
        background: no-repeat right 81% url(/assets/hero.webp);
        height: var(--lw-header-height);
        border-bottom: var(--lw-space-m) solid var(--lw-brand-color);
        display: flex;
        flex-flow: column nowrap;
        justify-content: space-between;
        h1 {
          margin: 0;
        }
      }

      footer {
        h3 {
          margin-top: 0;
        }

        height: var(--lw-footer-height);
        background-color: var(--lw-brand-color-dark);

        &,
        a[target="_blank"] {
          color: white;
          border: unset;
        }
      }
    `}
  </Style>
);

type Props = { lang: SupportedLocale; headerChildren?: Child; contentChildren: Child };

export function PublicFormLayout({ lang, headerChildren, contentChildren }: Props) {
  return Layout({
    lang,
    headChildren: style,
    contentChildren: (
      <Fragment>
        <header>
          <img width={199} heigh={40} src="/assets/logo.png" alt="Lobbywatch logo" />
          {headerChildren}
        </header>
        <main>{contentChildren}</main>
        <footer>
          <h3>{t("feedbackForm_footer_title")}</h3>
          <ul>
            <li>
              <a rel="noopener" target="_blank" href="https://lobbywatch.ch/ueber-uns/">
                {t("feedbackForm_footerLink_about")}
              </a>
            </li>
            <li>
              <a rel="noopener" target="_blank" href="https://lobbywatch.ch/#newsletter">
                {t("feedbackForm_footerLink_newsletter")}
              </a>
            </li>
            <li>
              <a rel="noopener" target="_blank" href="https://lobbywatch.ch/kontakt/">
                {t("feedbackForm_footerLink_contact")}
              </a>
            </li>
            <li>
              <a rel="noopener" target="_blank" href="https://lobbywatch.ch/spenden/">
                {t("feedbackForm_footerLink_support")}
              </a>
            </li>
          </ul>
        </footer>
      </Fragment>
    ),
  });
}
