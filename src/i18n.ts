import type { Context } from "hono";
import { getContext } from "hono/context-storage";
import { MessageFormat } from "messageformat";
import { DraftFunctions } from "messageformat/functions";
import z from "zod";
import { createLogger } from "./log.js";

const log = createLogger("i18n");

// TODO move messages into JSON files and add some completeness checks

const messageKeys = [
  "tableHeader_lastName",
  "tableHeader_firstName",
  "navTitle_feedback",
  "navTitle_logout",
  "feedbackForm_header_text",
  "feedbackForm_tableHeader_kind",
  "feedbackForm_tableHeader_function",
  "feedbackForm_tableHeader_organisationName",
  "feedbackForm_tableHeader_organisationLegalForm",
  "feedbackForm_response_legend",
  "feedbackForm_responseLabel_ok",
  "feedbackForm_responseLabel_wrong",
  "feedbackForm_responseLabel_comment",
  "feedbackForm_completeButton_label",
  "feedbackForm_saveButton_label",
  "feedbackRequests_headline",
  "requests_tableHeader_state",
  "feedbackView_header_text",
  "feedbackView_tableHeader_kind",
  "feedbackView_tableHeader_function",
  "feedbackView_tableHeader_organisationName",
  "feedbackView_tableHeader_organisationLegalForm",
  "feedbackView_tableHeader_compensation",
  "feedbackView_tableHeader_compensationDescription",
  "feedbackView_tableHeader_form",
  "feedbackView_tableHeader_response",
  "feedbackView_tableHeader_comment",
  "feedbackRequests_viewLink_text",
  "feedbackRequests_createRequestLink_text",
  "feedbackRequests_noRequests_text",
  "feedback_already_completed_text",
  "feedback_complete_header",
  "feedback_complete_text",
  "interests_compensation_payingMember",
  "interests_compensation_volunteer",
  "interests_compensation_paidUnknown",
  "interests_compensation_paid",
  "interests_compensation_tooltip",
  "logout_loginAgain_text",
  "requestFeedback_lastFeedback_columnHeader",
  "feedback_mandates_sectionTitle",
  "feedback_simpleMemberships_sectionTitle",
  "interest_kind_mitglied",
  "interest_kind_vorstand",
  "interest_kind_beirat",
  "interest_kind_taetig",
  "interest_kind_geschaeftsfuehrend",
  "interest_kind_gesellschafter",
  "interest_kind_finanziell",
  "interest_function_mitglied",
  "interest_function_praesident",
  "interest_function_vizepraesident",
  "interest_mainOccupation_hintText",
  "createFeedbackRequest_sendToPerson_buttonText",
  "createFeedbackRequest_sendToActiveUser_buttonText",
  "feedbackForm_globalComment_header",
  "feedbackForm_noKnownInterests_text",
  "paginator_previous_label",
  "paginator_next_label",
  "feedback_response_ok",
  "feedback_response_wrong",
  "feedbackForm_globalComment_label",
  "feedbackForm_header_title",
  "feedbackForm_profileLink_text",
  "feedbackForm_profileLink_text",
  "feedbackForm_footer_title",
  "feedbackForm_footerLink_about",
  "feedbackForm_footerLink_newsletter",
  "feedbackForm_footerLink_contact",
  "feedbackForm_footerLink_support",
  "requestFeedback_header_text",
  "requestFeedback_personType_columnHeader",
  "personType_mp",
  "personType_lobbyist",
  "requestFeedback_lastFeedback_sendRequest",
  "requestFeedback_checkbox_label",
  "completedFeedbackView_printButton_text",
] as const;

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const messageKeySchema = z.enum(messageKeys);
type MessageKey = z.infer<typeof messageKeySchema>;

export const supportedLocales = ["de", "fr"] as const;
const supportedLocalesSchema = z.enum(supportedLocales);
export type SupportedLocale = z.infer<typeof supportedLocalesSchema>;
export const fallbackLocale: SupportedLocale = "de";

const messagesDe: Array<[MessageKey, string]> = [
  ["tableHeader_lastName", "Nachname"],
  ["tableHeader_firstName", "Vorname"],
  ["navTitle_feedback", "Rückmeldungen"],
  ["navTitle_logout", "Ausloggen"],
  ["feedbackForm_header_text", "Interessenbindungen von {$firstName} {$lastName}"],
  ["feedbackForm_tableHeader_kind", "Art"],
  ["feedbackForm_tableHeader_function", "Funktion"],
  ["feedbackForm_tableHeader_organisationName", "Organisation"],
  ["feedbackForm_tableHeader_organisationLegalForm", "Rechtsform"],
  ["feedbackForm_response_legend", "Ihre Rückmeldung"],
  ["feedbackForm_responseLabel_ok", "Richtig"],
  ["feedbackForm_responseLabel_wrong", "Falsch"],
  ["feedbackForm_responseLabel_comment", "Kommentar"],
  ["feedbackForm_completeButton_label", "Rückmeldung absenden"],
  ["feedbackForm_saveButton_label", "Speichern"],
  ["feedbackRequests_headline", "Offene Rückmeldungsanfragen"],
  ["requests_tableHeader_state", "Status"],
  ["feedbackView_header_text", "Rückmeldungen von {$firstName} {$lastName}"],
  ["feedbackView_tableHeader_kind", "Art"],
  ["feedbackView_tableHeader_function", "Funktion"],
  ["feedbackView_tableHeader_organisationName", "Organisation"],
  ["feedbackView_tableHeader_organisationLegalForm", "Rechts\u00ADform"],
  ["feedbackView_tableHeader_compensation", "Vergütung"],
  ["feedbackView_tableHeader_compensationDescription", "Beschreibung"],
  ["feedbackView_tableHeader_form", "Rückmeldung"],
  ["feedbackView_tableHeader_response", "Antwort"],
  ["feedbackView_tableHeader_comment", "Kommentar"],
  ["feedbackRequests_viewLink_text", "Anschauen"],
  ["feedbackRequests_createRequestLink_text", "Rückmeldung anfragen"],
  ["feedbackRequests_noRequests_text", "Keine Anfragen vorhanden"],
  ["feedback_already_completed_text", "Diese Rückmeldungen können nicht mehr bearbeitet werden."],
  ["feedback_complete_header", "Danke"],
  ["feedback_complete_text", "Wir haben Ihre Rückmeldungen erhalten. Sie können diesen Tab nun schliessen."],
  ["interests_compensation_payingMember", "Zahlendes Mitglied"],
  ["interests_compensation_volunteer", "Ehrenamtlich"],
  ["interests_compensation_paidUnknown", "Bezahlt, Betrag unbekannt"],
  ["interests_compensation_paid", "Bezahlt, Betrag: {$amount :currency currency=CHF}"],
  ["interests_compensation_tooltip", "Hier fehlen uns genauere Angaben, teile Sie diese doch mit uns"],
  ["logout_loginAgain_text", "Erneut einloggen"],
  ["requestFeedback_lastFeedback_columnHeader", "Autorisiert am"],
  ["feedback_simpleMemberships_sectionTitle", "Einfache Mitgliedschaften"],
  ["feedback_mandates_sectionTitle", "Mandate"],
  ["interest_kind_mitglied", "Mitglied"],
  ["interest_kind_vorstand", "Vorstand"],
  ["interest_kind_beirat", "Beirat"],
  ["interest_kind_taetig", "Tätig"],
  ["interest_kind_geschaeftsfuehrend", "Geschäftsführend"],
  ["interest_kind_gesellschafter", "Gesellschafter:in"],
  ["interest_kind_finanziell", "Finanziell"],
  ["interest_function_mitglied", "Mitglied"],
  ["interest_function_praesident", "Präsident:in"],
  ["interest_function_vizepraesident", "Vizepräsident:in"],
  ["interest_mainOccupation_hintText", "hauptberuflich"],
  ["createFeedbackRequest_sendToPerson_buttonText", "Rückmeldung anfragen (echt jetzt)"],
  ["createFeedbackRequest_sendToActiveUser_buttonText", "Rückmeldung anfragen (als Test an dich gesendet)"],
  ["feedbackForm_globalComment_header", "Allgemeiner Kommentar"],
  ["feedbackForm_noKnownInterests_text", "Keine erfasst oder bekannt"],

  ["paginator_previous_label", "Vorherige Seite"],
  ["paginator_next_label", "Nächste Seite"],
  ["feedback_response_ok", "Richtig"],
  ["feedback_response_wrong", "Falsch"],
  ["feedbackForm_globalComment_label", "Allgemeiner Kommentar"],
  ["feedbackForm_header_title", "Rückmeldungsrunde {$year}"],
  ["feedbackForm_profileLink_text", "Ihr Lobbywatch-Profil"],
  ["feedbackForm_footer_title", "Lobbywatch"],
  ["feedbackForm_footerLink_about", "Über uns"],
  ["feedbackForm_footerLink_newsletter", "Newsletter abonnieren"],
  ["feedbackForm_footerLink_contact", "Kontaktieren"],
  ["feedbackForm_footerLink_support", "Unterstützen"],
  ["requestFeedback_header_text", "Rückmeldungen anfragen"],
  ["requestFeedback_personType_columnHeader", "Typ"],
  ["personType_mp", "Parlamentarier:in"],
  ["personType_lobbyist", "Lobbyist:in"],
  ["requestFeedback_lastFeedback_sendRequest", "Anfragen"],
  ["requestFeedback_checkbox_label", "Anfragen"],
  ["completedFeedbackView_printButton_text", "Ihre Rückmeldungen ausdrucken"],
];

const messagesFr: Array<[MessageKey, string]> = [
  ["tableHeader_lastName", "nom"],
  ["tableHeader_firstName", "prènom"],
  ["navTitle_feedback", "commentaires"],
  ["navTitle_logout", "se déconnecter"],
  ["feedbackForm_header_text", ""],
  ["feedbackForm_tableHeader_kind", ""],
  ["feedbackForm_tableHeader_function", ""],
  ["feedbackForm_tableHeader_organisationName", ""],
  ["feedbackForm_tableHeader_organisationLegalForm", ""],
  ["feedbackForm_response_legend", ""],
  ["feedbackForm_responseLabel_ok", ""],
  ["feedbackForm_responseLabel_wrong", ""],
  ["feedbackForm_responseLabel_comment", ""],
  ["feedbackForm_completeButton_label", ""],
  ["feedbackForm_saveButton_label", ""],
  ["feedbackRequests_headline", ""],
  ["requests_tableHeader_state", ""],
  ["feedbackView_header_text", ""],
  ["feedbackView_tableHeader_kind", ""],
  ["feedbackView_tableHeader_function", ""],
  ["feedbackView_tableHeader_organisationName", ""],
  ["feedbackView_tableHeader_organisationLegalForm", ""],
  ["feedbackView_tableHeader_compensation", ""],
  ["feedbackView_tableHeader_compensationDescription", ""],
  ["feedbackView_tableHeader_form", ""],
  ["feedbackView_tableHeader_response", ""],
  ["feedbackView_tableHeader_comment", ""],
  ["feedbackRequests_viewLink_text", ""],
  ["feedbackRequests_createRequestLink_text", ""],
  ["feedbackRequests_noRequests_text", ""],
  ["feedback_already_completed_text", ""],
  ["feedback_complete_header", ""],
  ["feedback_complete_text", ""],
  ["interests_compensation_payingMember", ""],
  ["interests_compensation_volunteer", ""],
  ["interests_compensation_paidUnknown", ""],
  ["interests_compensation_paid", ""],
  ["interests_compensation_tooltip", ""],
];

const translations = new Map<SupportedLocale, Map<MessageKey, string>>([
  ["de", new Map(messagesDe)],
  ["fr", new Map(messagesFr)],
]);

function prepareMessageFormats() {
  const mfs = new Map<SupportedLocale, Map<MessageKey, MessageFormat<"number" | "datetime">>>();
  for (const [lang, messages] of translations) {
    for (const [key, message] of messages) {
      if (!message) {
        log.warn("empty translation key", { key, lang });
        continue;
      }
      // TODO use getOrInsertComputed when node 26
      if (!mfs.has(lang)) {
        mfs.set(lang, new Map<MessageKey, MessageFormat>());
      }
      // @ts-expect-error ts still thinks the key might not exist
      mfs.get(lang).set(key, new MessageFormat([lang], message, { functions: DraftFunctions }));
    }
  }
  return mfs;
}

const messageFormats = prepareMessageFormats();

export function t(key: MessageKey, params?: Parameters<MessageFormat["format"]>[0]): string {
  const language = getLanguage(getContext());
  const messageFormat = messageFormats.get(language)?.get(key) ?? messageFormats.get(fallbackLocale)?.get(key);
  if (!messageFormat) {
    throw new Error(`unknown message key: ${key}`);
  }
  return messageFormat.format(params);
}

export function getLanguage(c: Context): SupportedLocale {
  return supportedLocalesSchema.parse(c.get("language"));
}
