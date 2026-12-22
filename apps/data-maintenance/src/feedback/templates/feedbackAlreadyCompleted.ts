import { html } from "hono/html";
import { t } from "../../i18n.js";

export function FeedbackAlreadyCompleted() {
  return html`<p>${t("feedback_already_completed_text")}</p>`;
}
