import { css, Style } from "hono/css";
import { Fragment } from "hono/jsx/jsx-runtime";
import type { Interest, Person } from "../../lwdata/schema.ts";
import type { FeedbackRequest } from "../schema.ts";
import type { Versioned } from "../persistence.ts";
import { t } from "../../i18n.ts";
import { getSavedResponse } from "../index.ts";

const style = (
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
  request: Versioned<FeedbackRequest>;
  person: Person;
};

export function FeedbackView({ interests, request, person }: Props) {
  return (
    <Fragment>
      <head>{style}</head>
      <h1>{t("feedbackView_header_text", person)}</h1>
      <h2>{t("feedback_mandates_sectionTitle")}</h2>
      <Table interests={interests.mandates} request={request} />
      <h2>{t("feedback_simpleMemberships_sectionTitle")}</h2>
      <Table interests={interests.memberships} request={request} />
    </Fragment>
  );
}

type TableProps = {
  interests: Array<Interest>;
  request: Versioned<FeedbackRequest>;
};

function Table({ interests, request }: TableProps) {
  return (
    <table>
      <thead>
        <tr>
          <th class="limited">{t("feedbackView_tableHeader_kind")}</th>
          <th class="limited">{t("feedbackView_tableHeader_function")}</th>
          <th>{t("feedbackView_tableHeader_organisationName")}</th>
          <th class="limited">
            {t("feedbackView_tableHeader_organisationLegalForm")}
          </th>
          <th>{t("feedbackView_tableHeader_compensation")}</th>
          <th>{t("feedbackView_tableHeader_response")}</th>
          <th>{t("feedbackView_tableHeader_comment")}</th>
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
            </td>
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
