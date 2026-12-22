import { html } from "hono/html";
import { t } from "../../i18n.js";

export function FeedbackCompleted() {
  return html`<h1>${t("feedback_complete_header")}</h1>
    <p>${t("feedback_complete_text")}</p>`;
}
