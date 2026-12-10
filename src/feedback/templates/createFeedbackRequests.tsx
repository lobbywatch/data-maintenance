import { css, Style } from "hono/css";
import { t } from "../../i18n.ts";
import type { Person } from "../../lwdata/schema.ts";
import { Fragment } from "hono/jsx/jsx-runtime";

type Props = {
  action: string;
  mps: Array<Person>;
};

export function CreateFeedbackRequests({ action, mps }: Props) {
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
              <th></th>
            </tr>
          </thead>
          <tbody>
            {mps.map((mp) => (
              <tr>
                <td>{mp.firstName}</td>
                <td>{mp.lastName}</td>
                <td>
                  <input type="hidden" name={`type_${mp.id}`} value={mp.type} />
                  <input type="checkbox" name="personIds" value={mp.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button class="scroll-follower">{t("table_newFeedbackButton")}</button>
      </form>
    </Fragment>
  );
}
