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
      td.form {
        display: flex;
        flex-flow: row wrap;
        gap: var(--lw-space-s);
      }

      form {
        height: 90dvh;
        overflow: auto;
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
  person: Person;
};

export function FeedbackForm({
  interests,
  completeAction,
  saveAction,
  request,
  person,
}: Props) {
  return (
    <Fragment>
      <head>
        {style}
        <script src="/ui/form.js"></script>
      </head>
      <h1>
        {t("feedbackForm_header_text", {
          firstName: person.firstName,
          lastName: person.lastName,
        })}
      </h1>
      <form method="post">
        <input type="hidden" name="version" value={request.version ?? ""} />
        <h2>{t("feedback_mandates_sectionTitle")}</h2>
        <Table interests={interests.mandates} request={request} />
        <h2>{t("feedback_simpleMemberships_sectionTitle")}</h2>
        <Table interests={interests.memberships} request={request} />
        <h2>{t("feedbackForm_globalComment_header")}</h2>
        <textarea id="comment_global" name="comment_global" cols={80} rows={10}>
          {request.data.state === "partial"
            ? request.data.formData.comment
            : ""}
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
