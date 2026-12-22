import { css, Style } from "hono/css";
import { Fragment } from "hono/jsx/jsx-runtime";
import { t } from "../../i18n.js";
import type { Interest, Person } from "../../lwdata/schema.js";
import type { Versioned } from "../persistence.js";
import type { CompletedFeedbackRequest, PartialFeedbackRequest, SentFeedbackRequest } from "../schema.js";
import { InterestTableReadOnly } from "./feedbackView.js";

type Props = {
  interests: { mandates: Array<Interest>; memberships: Array<Interest> };
  request: Versioned<SentFeedbackRequest | PartialFeedbackRequest | CompletedFeedbackRequest>;
  person: Person;
};

const style = (
  <Style>{css`
    @media print {
      body {
        font-size: small;
      }
      @page {
        size: landscape;
      }

      footer,
      #printPdf {
        display: none;
      }

      header {
        background: unset;
        height: unset;
        display: flex;
        flex-flow: row wrap;
      }

      table tr {
        border-bottom: thin solid #000;
      }
    }

    #printPdf {
      /* maybe use flex or something */
      position: absolute;
      right: var(--lw-space-l);
      top: calc(var(--lw-space-l) + var(--lw-header-height));
    }
  `}</Style>
);

export function CompletedFeedbackView({ interests, request, person }: Props) {
  return (
    <Fragment>
      <script src="/ui/completedForm.js" />
      {style}
      <h1>{t("feedbackView_header_text", person)}</h1>
      <button id="printPdf">{t("completedFeedbackView_printButton_text")}</button>
      <h2>{t("feedback_mandates_sectionTitle")}</h2>
      <InterestTableReadOnly interests={interests.mandates} request={request} />
      <h2>{t("feedback_simpleMemberships_sectionTitle")}</h2>
      <InterestTableReadOnly interests={interests.memberships} request={request} />
      <h2>{t("feedbackForm_globalComment_header")}</h2>
      <blockquote>{request.data.state !== "sent" ? request.data.formData?.comment : ""}</blockquote>
    </Fragment>
  );
}
