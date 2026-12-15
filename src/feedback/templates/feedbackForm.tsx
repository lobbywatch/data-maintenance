import { css, Style } from "hono/css";
import { Fragment } from "hono/jsx/jsx-runtime";
import { t } from "../../i18n.ts";
import type { Interest } from "../../lwdata/schema.ts";
import type { PartialFeedbackRequest, SentFeedbackRequest } from "../schema.ts";
import type { Versioned } from "../persistence.ts";
import { getSavedResponse } from "../index.ts";

const style = (
  <Style>
    {css`
      table {
        width: 100%;
      }

      fieldset {
        display: flex;
        flex-flow: row wrap;
        gap: var(--s1);
      }

      tbody tr:nth-of-type(odd) {
        background: var(--zebra-color);
      }

      form {
        height: 90dvh;
        overflow: auto;
      }

      thead tr {
        position: sticky;
        top: 0;
        background: var(--bg-color);
      }

      th.limited {
        max-width: 5%;
      }

      .formcontrol:not([hidden]) {
        display: flex;
        flex-flow: row wrap;
        align-items: flex-start;
      }

      div.formbuttons {
        position: sticky;
        bottom: 0;
        background: var(--bg-color);
        padding-block: var(--s1);
      }

      details.unknown-compensation-hint {
        display: inline;
        summary {
          display: inline;
        }
        span {
          background-color: var(--brand-color);
          padding: var(--s-1) var(--s1);
          border-radius: var(--border-radius);
        }
      }
    `}
  </Style>
);

type Props = {
  interests: { mandates: Array<Interest>; memberships: Array<Interest> };
  completeAction: string;
  saveAction: string;
  request: Versioned<SentFeedbackRequest | PartialFeedbackRequest>;
};

export function FeedbackForm({
  interests,
  completeAction,
  saveAction,
  request,
}: Props) {
  return (
    <Fragment>
      <head>
        {style}
        <script src="/ui/form.js"></script>
      </head>
      <h1>{t("feedbackForm_header_text")}</h1>
      <form method="post">
        <h2>{t("feedback_mandates_sectionTitle")}</h2>
        <Table interests={interests.mandates} request={request} />
        <h2>{t("feedback_simpleMemberships_sectionTitle")}</h2>
        <Table interests={interests.memberships} request={request} />
        <div class="formbuttons">
          <button formaction={completeAction}>
            {t("feedbackForm_completeButton_label")}
          </button>
          <button formnovalidate formaction={saveAction}>
            {t("feedbackForm_saveButton_label")}
          </button>
        </div>
      </form>
    </Fragment>
  );
}

function Table({
  interests,
  request,
}: {
  interests: Array<Interest>;
  request: Versioned<SentFeedbackRequest | PartialFeedbackRequest>;
}) {
  return (
    <table>
      <thead>
        <tr>
          <th class="limited">{t("feedbackForm_tableHeader_kind")}</th>
          <th class="limited">{t("feedbackForm_tableHeader_function")}</th>
          <th>{t("feedbackForm_tableHeader_organisationName")}</th>
          <th class="limited">
            {t("feedbackView_tableHeader_organisationLegalForm")}
          </th>
          <th>{t("feedbackView_tableHeader_compensation")}</th>
          <th>{t("feedbackView_tableHeader_form")}</th>
        </tr>
      </thead>
      <tbody>
        {interests.map((interest) => (
          <tr>
            <td>{t(`interest_kind_${interest.kind}`)}</td>
            <td>
              {interest.function && t(`interest_function_${interest.function}`)}
            </td>
            <td>{interest.organisation.name}</td>
            <td>{interest.organisation.legalForm}</td>
            <td>
              {t(
                `interests_compensation_${interest.compensation.type}`,
                interest.compensation,
              )}
              {interest.compensation.description && (
                <Fragment>
                  <br />
                  <i>{interest.compensation.description}</i>
                </Fragment>
              )}
              {interest.compensation.type == "paidUnknown" && (
                <details class="unknown-compensation-hint">
                  <summary>
                    <img
                      width="30"
                      height="30"
                      src="/assets/the-all-seeking-eye.png"
                    />
                  </summary>
                  <span>{t("interests_compensation_tooltip")}</span>
                </details>
              )}
            </td>
            <td>
              <fieldset>
                <legend>{t("feedbackForm_response_legend")}</legend>
                <div class="formcontrol">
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
                <div class="formcontrol">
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
                <div class="formcontrol" hidden>
                  <label for={`comment_${interest.id}`}>
                    {t("feedbackForm_responseLabel_comment")}
                  </label>
                  <textarea
                    cols={40}
                    rows={3}
                    name={`comment_${interest.id}`}
                    id={`comment_${interest.id}`}
                  >
                    {getSavedResponse(request, interest).comment}
                  </textarea>
                </div>
              </fieldset>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
