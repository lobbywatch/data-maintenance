import { css, Style } from "hono/css";
import { Fragment } from "hono/jsx/jsx-runtime";
import { t } from "../../i18n.ts";
import type { Interest } from "../../lwdata/schema.ts";
import {
  type PartialFeedbackRequest,
  type SentFeedbackRequest,
} from "../schema.ts";
import type { Versioned } from "../persistence.ts";
import { getSavedResponse } from "../index.ts";
import {
  InterestTableCommonColumns,
  InterestTableCommonHeaderColumns,
} from "./feedbackView.tsx";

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
        <h2>{t("feedbackForm_globalComment_header")}</h2>
        <textarea id="comment_global" name="comment_global" cols={80} rows={10}>
          {request.data.state === "partial" ? request.data.form.comment : ""}
        </textarea>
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
  if (interests.length === 0) {
    return <p>{t("feedbackForm_noKnownInterests_text")}</p>;
  }

  return (
    <table>
      <thead>
        <tr>
          {InterestTableCommonHeaderColumns()}
          <th>{t("feedbackView_tableHeader_form")}</th>
        </tr>
      </thead>
      <tbody>
        {interests.map((interest) => (
          <tr>
            {InterestTableCommonColumns(interest)}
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
