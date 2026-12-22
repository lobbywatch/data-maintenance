import { css, Style } from "hono/css";
import { Fragment } from "hono/jsx/jsx-runtime";
import type { Config } from "../../config.js";
import { dateTimeFormat } from "../../datetime.js";
import { t } from "../../i18n.js";
import type { Paginated } from "../../lwdata/index.js";
import type { Person } from "../../lwdata/schema.js";
import { Paginator } from "../../templates/Paginator.js";

type Props = {
  action: string;
  mps: Paginated<Array<Person>>;
  feedbackRecipient: Config["feedback_recipient"];
  url: URL;
};

export function CreateFeedbackRequests({ action, mps, feedbackRecipient, url }: Props) {
  const style = css`
    .firstName {
      width: 6%;
    }
    .lastName {
      width: 6%;
    }
    .type {
      width: 8%;
    }
    .lastFeedback {
      width: 7%;
    }
    .checkbox {
      width: 5%;
    }
  `;
  return (
    <Fragment>
      <Style>{style}</Style>
      <h1>{t("requestFeedback_header_text")}</h1>
      <form action={action} method="post">
        <table>
          <thead>
            <tr>
              <th class="firstName">{t("tableHeader_firstName")}</th>
              <th class="lastName">{t("tableHeader_lastName")}</th>
              <th class="type">{t("requestFeedback_personType_columnHeader")}</th>
              <th class="lastFeedback">{t("requestFeedback_lastFeedback_columnHeader")}</th>
              <th class="checkbox">{t("requestFeedback_lastFeedback_sendRequest")}</th>
            </tr>
          </thead>
          <tbody>
            {mps.data.map((mp) => {
              const checkboxId = `request_person_${mp.id}_${mp.type}`;
              return (
                <tr>
                  <td>{mp.firstName}</td>
                  <td>{mp.lastName}</td>
                  <td>{t(`personType_${mp.type}`)}</td>
                  <td>{mp.lastFeedbackAt && dateTimeFormat.format(mp.lastFeedbackAt)}</td>
                  <td>
                    <input type="hidden" name={`type_${mp.id}`} value={mp.type} />
                    <input type="checkbox" id={checkboxId} name="personIds" value={mp.id} />
                    <label for={checkboxId}>{t("requestFeedback_checkbox_label")}</label>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button>
          {feedbackRecipient === "person"
            ? t("createFeedbackRequest_sendToPerson_buttonText")
            : t("createFeedbackRequest_sendToActiveUser_buttonText")}
        </button>
      </form>
      <Paginator url={url} paginated={mps} />
    </Fragment>
  );
}
