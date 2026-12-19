import { css, Style } from "hono/css";
import { Fragment } from "hono/jsx/jsx-runtime";
import { t } from "../../i18n.ts";
import type { Interest, Person } from "../../lwdata/schema.ts";
import {
  type PartialFeedbackRequest,
  type SentFeedbackRequest,
} from "../schema.ts";
import type { Versioned } from "../persistence.ts";
import { getSavedResponse } from "../index.ts";
import {
  commonTableStyle,
  InterestTableCommonColumns,
  InterestTableCommonHeaderColumns,
} from "./feedbackView.tsx";

const style = (
  <Style>
    {css`
      :root {
        --lw-header-height: 22vh;
        --lw-footer-height: 15vh;
        --lw-form-height: calc(
          100vh - var(--lw-header-height) - var(--lw-footer-height)
        );
      }

      body {
        padding: 0;
        margin: 0;
      }

      td.form {
        display: flex;
        flex-flow: row wrap;
        gap: var(--lw-space-s);
      }

      form {
        height: var(--lw-form-height);
        overflow: auto;
      }

      .formControl:not([hidden]) {
        display: flex;
        flex-flow: row wrap;
        align-items: flex-start;

        &.vertical {
          flex-direction: column;
        }
      }

      div.formButtons {
        position: sticky;
        bottom: 0;
        background: var(--lw-bg-color);
        padding-block: var(--lw-space-s);
        display: flex;
        flex-flow: row nowrap;
        gap: var(--lw-space-s);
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

      a.profileLink {
        /* maybe use flex or something */
        position: absolute;
        right: var(--lw-space-l);
        top: calc(var(--lw-space-l) + var(--lw-header-height));
      }
    `}
  </Style>
);

type Props = {
  interests: { mandates: Array<Interest>; memberships: Array<Interest> };
  completeAction: string;
  saveAction: string;
  request: Versioned<SentFeedbackRequest | PartialFeedbackRequest>;
  person: Person;
};

export function FeedbackForm({
  interests,
  completeAction,
  saveAction,
  request,
  person,
}: Props) {
  const lwProfileUrl = new URL(
    `/${person.contactLanguage}/parlamentarier/${person.id}/${person.firstName}%20${person.lastName}`,
    "https://daten.lobbywatch.ch",
  );

  // make it a string because messageformat ignores useGrouping=false
  // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat#usegrouping
  const year = new Date(request.data.createdAt).getFullYear().toString();

  return (
    <Fragment>
      <head>
        {style}
        <script src="/ui/form.js"></script>
      </head>
      <header>
        <img width={199} heigh={40} src="/assets/logo.png" />
        <h1>
          {t("feedbackForm_header_title", {
            year,
          })}
        </h1>
      </header>
      <main>
        <h2>
          {t("feedbackForm_header_text", {
            firstName: person.firstName,
            lastName: person.lastName,
          })}
        </h2>
        <a class="profileLink" href={lwProfileUrl.href} target="_blank">
          {t("feedbackForm_profileLink_text")}
        </a>
        <form method="post">
          <input type="hidden" name="version" value={request.version ?? ""} />
          <h3>{t("feedback_mandates_sectionTitle")}</h3>
          <Table interests={interests.mandates} request={request} />
          <h3>{t("feedback_simpleMemberships_sectionTitle")}</h3>
          <Table interests={interests.memberships} request={request} />
          <h3>{t("feedbackForm_globalComment_header")}</h3>
          <div class="formControl vertical">
            <label for="comment_global">
              {t("feedbackForm_globalComment_label")}
            </label>
            <textarea
              id="comment_global"
              name="comment_global"
              cols={80}
              rows={10}
            >
              {request.data.state === "partial"
                ? request.data.formData.comment
                : ""}
            </textarea>
          </div>
          <div class="formButtons">
            <button formaction={completeAction}>
              {t("feedbackForm_completeButton_label")}
            </button>
            <button formnovalidate formaction={saveAction}>
              {t("feedbackForm_saveButton_label")}
            </button>
          </div>
        </form>
      </main>
      <footer>
        <h3>{t("feedbackForm_footer_title")}</h3>
        <ul>
          <li>
            <a target="_blank" href="https://lobbywatch.ch/ueber-uns/">
              {t("feedbackForm_footerLink_about")}
            </a>
          </li>
          <li>
            <a target="_blank" href="https://lobbywatch.ch/#newsletter">
              {t("feedbackForm_footerLink_newsletter")}
            </a>
          </li>
          <li>
            <a target="_blank" href="https://lobbywatch.ch/kontakt/">
              {t("feedbackForm_footerLink_contact")}
            </a>
          </li>
          <li>
            <a target="_blank" href="https://lobbywatch.ch/spenden/">
              {t("feedbackForm_footerLink_support")}
            </a>
          </li>
        </ul>
      </footer>
    </Fragment>
  );
}

const tableStyle = (
  <Style>{css`
    ${commonTableStyle}
    th.form {
      width: 15%;
    }
  `}</Style>
);

type TableProps = {
  interests: Array<Interest>;
  request: Versioned<SentFeedbackRequest | PartialFeedbackRequest>;
};

function Table({ interests, request }: TableProps) {
  if (interests.length === 0) {
    return <p>{t("feedbackForm_noKnownInterests_text")}</p>;
  }

  return (
    <Fragment>
      <head>{tableStyle}</head>
      <table>
        <thead>
          <tr>
            {InterestTableCommonHeaderColumns()}
            <th class="form">{t("feedbackView_tableHeader_form")}</th>
          </tr>
        </thead>
        <tbody>
          {interests.map((interest) => (
            <tr>
              {InterestTableCommonColumns(interest)}
              <td class="form">
                <div class="formControl">
                  <input
                    required
                    type="radio"
                    value="ok"
                    name={`response_${interest.id}`}
                    checked={
                      getSavedResponse(request, interest).response == "ok"
                    }
                    id={`response_ok_${interest.id}`}
                  />
                  <label for={`response_ok_${interest.id}`}>
                    {t("feedbackForm_responseLabel_ok")}
                  </label>
                </div>
                <div class="formControl">
                  <input
                    required
                    type="radio"
                    value="wrong"
                    name={`response_${interest.id}`}
                    checked={
                      getSavedResponse(request, interest).response == "wrong"
                    }
                    id={`response_wrong_${interest.id}`}
                  />
                  <label for={`response_wrong_${interest.id}`}>
                    {t("feedbackForm_responseLabel_wrong")}
                  </label>
                </div>
                <div class="formControl" hidden>
                  <label for={`comment_${interest.id}`}>
                    {t("feedbackForm_responseLabel_comment")}
                  </label>
                  <textarea
                    cols={25}
                    rows={3}
                    name={`comment_${interest.id}`}
                    id={`comment_${interest.id}`}
                  >
                    {getSavedResponse(request, interest).comment}
                  </textarea>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Fragment>
  );
}
