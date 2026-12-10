import { t } from "../../i18n.ts";
import { html } from "hono/html";

export function FeedbackCompleted() {
  return html`<h1>${t("feedback_complete_header")}</h1>
    <p>{t( 'feedback_complete_text' )}</p>`;
}
