import { css, Style } from "hono/css";
import { Fragment, type JSX } from "hono/jsx/jsx-runtime";
import type { Interest, Person } from "../../lwdata/schema.ts";
import type {
  CompletedFeedbackRequest,
  FeedbackRequest,
  PartialFeedbackRequest,
  SentFeedbackRequest,
} from "../schema.ts";
import type { Versioned } from "../persistence.ts";
import { t } from "../../i18n.ts";
import { getSavedResponse } from "../index.ts";

const feedbackViewStyle = (
  <Style>
    {css`
      table {
        width: 100%;
      }
      tr:has(td.ok) {
        background-color: #93ce7c;
      }
      tr:has(td.wrong) {
        background-color: #ff8989;
      }
      th.limited {
        max-width: 5%;
      }
    `}
  </Style>
);

type Props = {
  interests: { mandates: Array<Interest>; memberships: Array<Interest> };
  request: Versioned<
    SentFeedbackRequest | PartialFeedbackRequest | CompletedFeedbackRequest
  >;
  person: Person;
};

export function FeedbackView({ interests, request, person }: Props) {
  return (
    <Fragment>
      <head>{feedbackViewStyle}</head>
      <h1>{t("feedbackView_header_text", person)}</h1>
      <h2>{t("feedback_mandates_sectionTitle")}</h2>
      <Table interests={interests.mandates} request={request} />
      <h2>{t("feedback_simpleMemberships_sectionTitle")}</h2>
      <Table interests={interests.memberships} request={request} />
      <h2>{t("feedbackForm_globalComment_header")}</h2>
      <blockquote>
        {request.data.state !== "sent" ? request.data.form?.comment : ""}
      </blockquote>
    </Fragment>
  );
}

type TableProps = {
  interests: Array<Interest>;
  request: Versioned<FeedbackRequest>;
};

function Table({ interests, request }: TableProps) {
  if (interests.length === 0) {
    return <p>{t("feedbackForm_noKnownInterests_text")}</p>;
  }

  return (
    <table>
      <thead>
        <tr>
          {InterestTableCommonHeaderColumns()}
          <th>{t("feedbackView_tableHeader_response")}</th>
          <th>{t("feedbackView_tableHeader_comment")}</th>
        </tr>
      </thead>
      <tbody>
        {interests.map((interest) => (
          <tr>
            {InterestTableCommonColumns(interest)}
            <td class={getSavedResponse(request, interest).response}>
              {getSavedResponse(request, interest).response}
            </td>
            <td>{getSavedResponse(request, interest).comment}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function InterestTableCommonHeaderColumns() {
  return (
    <Fragment>
      <th class="limited">{t("feedbackView_tableHeader_kind")}</th>
      <th class="limited">{t("feedbackView_tableHeader_function")}</th>
      <th>{t("feedbackView_tableHeader_organisationName")}</th>
      <th class="limited">
        {t("feedbackView_tableHeader_organisationLegalForm")}
      </th>
      <th>{t("feedbackView_tableHeader_compensation")}</th>
    </Fragment>
  );
}

export function InterestTableCommonColumns(interest: Interest) {
  return (
    <Fragment>
      <td>
        {t(`interest_kind_${interest.kind}`)}
        {interest.mainOccupation
          ? ` (${t("interest_mainOccupation_hintText")})`
          : null}
      </td>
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
        {interest.compensation.type == "paidUnknown" && CompensationHint()}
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
        background-color: var(--brand-color);
        padding: var(--s-1) var(--s1);
        border-radius: var(--border-radius);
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
          <img width="30" height="30" src="/assets/the-all-seeking-eye.png" />
        </summary>
        <span>{t("interests_compensation_tooltip")}</span>
      </details>
    </Fragment>
  );
}
