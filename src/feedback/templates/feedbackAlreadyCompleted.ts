import { html } from "hono/html";
import { t } from "../../i18n.ts";

export function FeedbackAlreadyCompleted() {
  return html`<p>${t("feedback_already_completed_text")}</p>`;
}
