import { css, Style } from "hono/css";
import { t } from "../../i18n.ts";
import type { Person } from "../../lwdata/schema.ts";
import { Fragment } from "hono/jsx/jsx-runtime";
import { dateTimeFormat } from "../../datetime.ts";
import type { Config } from "../../config.ts";
import type { Paginated } from "../../lwdata/index.ts";
import { Paginator } from "../../templates/Paginator.tsx";

type Props = {
  action: string;
  mps: Paginated<Array<Person>>;
  feedbackRecipient: Config["feedback_recipient"];
  url: URL;
};

export function CreateFeedbackRequests({
  action,
  mps,
  feedbackRecipient,
  url,
}: Props) {
  const style = css`
    .scroll-follower {
      position: fixed;
      bottom: 10px;
      right: 33%;
    }
  `;
  return (
    <Fragment>
      <Style>{style}</Style>
      <form action={action} method="post">
        <table>
          <thead>
            <tr>
              <th>{t("tableHeader_firstName")}</th>
              <th>{t("tableHeader_lastName")}</th>
              <th>{t("requestFeedback_lastFeedback_columnHeader")}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {mps.data.map((mp) => (
              <tr>
                <td>{mp.firstName}</td>
                <td>{mp.lastName}</td>
                <td>
                  {mp.lastFeedbackAt &&
                    dateTimeFormat.format(mp.lastFeedbackAt)}
                </td>
                <td>
                  <input type="hidden" name={`type_${mp.id}`} value={mp.type} />
                  <input type="checkbox" name="personIds" value={mp.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button class="scroll-follower">
          {feedbackRecipient === "person"
            ? t("createFeedbackRequest_sendToPerson_buttonText")
            : t("createFeedbackRequest_sendToActiveUser_buttonText")}
        </button>
      </form>
      <Paginator url={url} paginated={mps} />
    </Fragment>
  );
}
