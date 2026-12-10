import { Fragment } from "hono/jsx/jsx-runtime";
import { t } from "../../i18n.ts";
import type { FeedbackRequest } from "../schema.ts";
import type { Person } from "../../lwdata/schema.ts";

type Props = {
  feedbackRequests: Array<{
    request: FeedbackRequest;
    viewLink: URL;
    person: Person;
  }>;
  createRequestLink: string;
};

export function FeedbackRequestList({
  feedbackRequests,
  createRequestLink,
}: Props) {
  return (
    <Fragment>
      <h1>{t("feedbackRequests_headline")}</h1>
      <table>
        <thead>
          <tr>
            <th>{t("requests_tableHeader_state")}</th>
            <th>{t("tableHeader_firstName")}</th>
            <th>{t("tableHeader_lastName")}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {feedbackRequests.length === 0 ? (
            <tr>
              <td colspan={4}>{t("feedbackRequests_noRequests_text")}</td>
            </tr>
          ) : (
            feedbackRequests.map((request) => (
              <tr>
                <td>{request.request.state}</td>
                <td>{request.person.firstName}</td>
                <td>{request.person.lastName}</td>
                <td>
                  <a href={request.viewLink.href}>
                    {t("feedbackRequests_viewLink_text")}
                  </a>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <p>
        <a href={createRequestLink}>
          {t("feedbackRequests_createRequestLink_text")}
        </a>
      </p>
    </Fragment>
  );
}
