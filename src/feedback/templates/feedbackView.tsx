import { css, Style } from "hono/css";
import { Fragment, type JSX } from "hono/jsx/jsx-runtime";
import { t } from "../../i18n.ts";
import type { Interest, Person } from "../../lwdata/schema.ts";
import { getSavedResponse } from "../index.ts";
import type { Versioned } from "../persistence.ts";
import type {
  CompletedFeedbackRequest,
  FeedbackRequest,
  PartialFeedbackRequest,
  SentFeedbackRequest,
} from "../schema.ts";

type Props = {
  interests: { mandates: Array<Interest>; memberships: Array<Interest> };
  request: Versioned<SentFeedbackRequest | PartialFeedbackRequest | CompletedFeedbackRequest>;
  person: Person;
};

export function FeedbackView({ interests, request, person }: Props) {
  return (
    <Fragment>
      <head>{tableStyle}</head>
      <h1>{t("feedbackView_header_text", person)}</h1>
      <h2>{t("feedback_mandates_sectionTitle")}</h2>
      <InterestTableReadOnly interests={interests.mandates} request={request} />
      <h2>{t("feedback_simpleMemberships_sectionTitle")}</h2>
      <InterestTableReadOnly interests={interests.memberships} request={request} />
      <h2>{t("feedbackForm_globalComment_header")}</h2>
      <blockquote>{request.data.state !== "sent" ? request.data.formData?.comment : ""}</blockquote>
    </Fragment>
  );
}

export const commonTableStyle = css`
  table {
    width: 100%;
  }

  thead tr {
    position: sticky;
    top: 0;
  }

  th.kind {
    width: 12%;
  }

  th.function {
    width: 12%;
  }

  th.legalForm {
    width: 6%;
  }
`;

const tableStyle = (
  <Style>
    {css`
      ${commonTableStyle}
      th.response {
        width: 6%;
      }
      th.comment {
        width: 10%;
      }
      tr:has(td.ok) {
        border-left: thick solid var(--lw-success-color);
        border-right: thick solid var(--lw-success-color);
      }
      tr:has(td.wrong) {
        border-left: thick solid var(--lw-problem-color);
        border-right: thick solid var(--lw-problem-color);
      }

      td.ok span {
        background-color: var(--lw-success-color);
        text-align: center;
        padding: var(--lw-space-xs);
      }

      td.wrong span {
        background-color: var(--lw-problem-color);
        text-align: center;
        padding: var(--lw-space-xs);
      }
    `}
  </Style>
);

type TableProps = {
  interests: Array<Interest>;
  request: Versioned<FeedbackRequest>;
};

export function InterestTableReadOnly({ interests, request }: TableProps) {
  if (interests.length === 0) {
    return <p>{t("feedbackForm_noKnownInterests_text")}</p>;
  }

  return (
    <Fragment>
      {tableStyle}
      <table>
        <thead>
          <tr>
            {InterestTableCommonHeaderColumns()}
            <th class="response">{t("feedbackView_tableHeader_response")}</th>
            <th class="comment">{t("feedbackView_tableHeader_comment")}</th>
          </tr>
        </thead>
        <tbody>
          {interests.map((interest) => {
            const saved = getSavedResponse(request, interest);
            return (
              <tr>
                {InterestTableCommonColumns(interest)}
                <td class={saved.response}>
                  {saved.response && <span>{t(`feedback_response_${saved.response}`)}</span>}
                </td>
                <td>{saved.comment}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Fragment>
  );
}

export function InterestTableCommonHeaderColumns() {
  return (
    <Fragment>
      <th class="kind">{t("feedbackView_tableHeader_kind")}</th>
      <th class="function">{t("feedbackView_tableHeader_function")}</th>
      <th>{t("feedbackView_tableHeader_organisationName")}</th>
      <th class="legalForm">{t("feedbackView_tableHeader_organisationLegalForm")}</th>
      <th>{t("feedbackView_tableHeader_compensation")}</th>
    </Fragment>
  );
}

export function InterestTableCommonColumns(interest: Interest) {
  return (
    <Fragment>
      <td>
        {t(`interest_kind_${interest.kind}`)}
        {interest.mainOccupation ? ` (${t("interest_mainOccupation_hintText")})` : null}
      </td>
      <td>{interest.function && t(`interest_function_${interest.function}`)}</td>
      <td>{interest.organisation.name}</td>
      <td>{interest.organisation.legalForm}</td>
      <td>
        {t(`interests_compensation_${interest.compensation.type}`, interest.compensation)}
        {interest.compensation.description && (
          <Fragment>
            <br />
            <i>{interest.compensation.description}</i>
          </Fragment>
        )}
        {interest.compensation.type === "paidUnknown" && CompensationHint()}
      </td>
    </Fragment>
  );
}

const compensationHintStyle = (
  <Style>{css`
    details.unknown-compensation-hint {
      display: inline;
      summary {
        display: inline;
      }
      span {
        background-color: var(--lw-brand-color);
        padding: var(--lw-space-s) var(--lw-space-m);
        border-radius: var(--lw-border-radius);
      }
    }
  `}</Style>
);

function CompensationHint(): JSX.Element {
  return (
    <Fragment>
      {compensationHintStyle}
      <details class="unknown-compensation-hint">
        <summary>
          <img width="30" height="30" src="/assets/the-all-seeking-eye.png" alt="" />
        </summary>
        <span>{t("interests_compensation_tooltip")}</span>
      </details>
    </Fragment>
  );
}
