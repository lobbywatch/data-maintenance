import { randomBytes } from "node:crypto";
import { Readable } from "node:stream";
import { MessageFormat } from "messageformat";
import { DraftFunctions } from "messageformat/functions";
import type { User } from "../auth.ts";
import { config } from "../config.ts";
import { createLogger } from "../log.ts";
import { getPerson } from "../lwdata/index.ts";
import type { Interest, Person } from "../lwdata/schema.ts";
import { withMailer } from "./mail.ts";
import { saveFeedback, type Versioned } from "./persistence.ts";
import {
  type CompleteFeedback,
  completeFeedbackSchema,
  createFeedbackRequestSchema,
  type FeedbackRequest,
  type FeedbackResponse,
  feedbackFormDataSchema,
  type PartialFeedback,
  partialFeedbackSchema,
  preprocessFormData,
} from "./schema.ts";

const log = createLogger("feedback");
const TEMPLATES: Record<Person["type"], Record<Person["contactLanguage"], { subject: string; body: string }>> = {
  mp: {
    de: {
      subject: "Bitte ausfüllen",
      body: `Guten Tag {$name}

Lobbywatch recherchiert und dokumentiert die Interessenbindungen der Mitglieder des Schweizer Parlaments und macht diese öffentlich zugänglich.

Wir bitten Sie, Ihre aktuell erfassten Interessenbindungen unter folgendem Link zu überprüfen und gegebenenfalls zu ergänzen:

<a href="{$link}">Interessenbindungen überprüfen</a>

Darüber hinaus würden wir uns freuen, wenn Sie mit der freiwilligen Offenlegung Ihrer Mandatsentschädigungen einen Beitrag zu mehr Transparenz in der Schweizer Politik leisten.

Wir freuen uns über Ihre Rückmeldung bis zum {$deadline :date} und stehen Ihnen bei Fragen gerne zur Verfügung.

Besten Dank für Ihre Unterstützung.

Freundliche Grüsse`,
    },
    fr: {
      subject: "Bonjour",
      body: `Bonjour {$name},

Lobbywatch enquête et recense les liens d'intérêts des membres du Parlement suisse, puis les rend publics.

Nous vous prions de bien vouloir vérifier vos liens d'intérêts actuellement enregistrés en cliquant sur le lien suivant et de les compléter si nécessaire :

{$link}

Par ailleurs, nous serions ravis que vous contribuiez à une plus grande transparence dans la politique suisse en divulguant volontairement le montant de vos indemnités de mandat.

Nous attendons avec impatience votre réponse d'ici le {$deadline :date} et restons à votre disposition pour toute question.

Merci beaucoup pour votre soutien.

Cordialement`,
    },
  },
  lobbyist: {
    de: {
      subject: "",
      body: "",
    },
    fr: {
      subject: "",
      body: "",
    },
  },
};

export function createSecretLink(request: FeedbackRequest, person: Person): URL {
  return new URL(`/${person.contactLanguage}/feedback/${request.id}/form`, config().base_url);
}

export function createViewLink(request: FeedbackRequest): URL {
  return new URL(`/de/feedback/${request.id}/view`, config().base_url);
}

export async function createFeedbackRequests(body: unknown): Promise<Array<Versioned<FeedbackRequest>>> {
  const parsedFormBody = createFeedbackRequestSchema.parse(body);
  const requests = Readable.from(parsedFormBody.persons)
    .map(
      async (person) => {
        const data: FeedbackRequest = {
          state: "new",
          id: generateRequestId(),
          personId: person.id,
          personType: person.type,
          createdAt: new Date(),
        };
        return saveFeedback(data, null);
      },
      { concurrency: 1 },
    )
    .toArray();
  return requests;
}

export function generateRequestId(): string {
  return randomBytes(32).toString("hex");
}

export async function sendFeedbackRequests(
  currentUser: User,
  deadline: Date,
  feedbackRequests: Array<Versioned<FeedbackRequest>>,
): Promise<void> {
  if (feedbackRequests.length === 0 || feedbackRequests.some((request) => request.data.state !== "new")) {
    log.warn("aborted sending feedback requests", {
      feedbackRequests: feedbackRequests.map((request) => ({
        id: request.data.id,
        version: request.version,
        state: request.data.state,
      })),
    });
    return;
  }

  await withMailer(async (sendMail) => {
    for (const feedbackRequest of feedbackRequests) {
      const person = await getPerson(feedbackRequest.data.personId, feedbackRequest.data.personType);
      const secretLink = createSecretLink(feedbackRequest.data, person);
      const template = TEMPLATES[person.type][person.contactLanguage];

      const text = new MessageFormat(["de-CH"], template.body, {
        functions: DraftFunctions,
      }).format({
        link: secretLink,
        deadline,
        name: `${person.firstName} ${person.lastName}`,
      });

      const result = await sendMail({
        to: getRecipient(person, currentUser),
        from: config().smtp_user,
        subject: template.subject,
        text,
        replyTo: "autorisierung@lobbywatch.ch",
      });

      const ts = new Date();
      if (result.ok) {
        const updatedFeedbackRequest: FeedbackRequest = {
          ...feedbackRequest.data,
          state: "sent",
          sentAt: ts,
          updatedAt: ts,
        };
        await saveFeedback(updatedFeedbackRequest, feedbackRequest.version);
      } else {
        const updatedFeedbackRequest: FeedbackRequest = {
          ...feedbackRequest.data,
          state: "failed",
          updatedAt: ts,
          failedAt: ts,
          message: result.response,
        };
        await saveFeedback(updatedFeedbackRequest, feedbackRequest.version);
      }
    }
  });
}

export async function savePartialFeedback(feedbackRequest: Versioned<FeedbackRequest>, body: unknown): Promise<void> {
  if (feedbackRequest.data.state === "new" || feedbackRequest.data.state === "failed") {
    throw new Error("request cannot be new or failed");
  }
  const feedback = parsePartialFeedback(body);
  const updatedRequest: FeedbackRequest = {
    ...feedbackRequest.data,
    state: "partial",
    updatedAt: new Date(),
    formData: feedback.data,
  };
  await saveFeedback(updatedRequest, feedback.version);
}

export async function saveCompleteFeedback(feedbackRequest: Versioned<FeedbackRequest>, body: unknown): Promise<void> {
  if (feedbackRequest.data.state === "new" || feedbackRequest.data.state === "failed") {
    throw new Error("request cannot be new or failed");
  }
  const feedback = parseCompleteFeedback(body);
  const updatedRequest: FeedbackRequest = {
    ...feedbackRequest.data,
    state: "completed",
    updatedAt: new Date(),
    formData: feedback.data,
  };
  await saveFeedback(updatedRequest, feedback.version);
}

export function parseCompleteFeedback(body: unknown): Versioned<CompleteFeedback> {
  const parsedBody = feedbackFormDataSchema.parse(body);
  return {
    version: parsedBody.version === "" ? null : parsedBody.version,
    data: completeFeedbackSchema.parse({
      comment: parsedBody.comment_global ?? "",
      interests: preprocessFormData(parsedBody),
    }),
  };
}

export function parsePartialFeedback(body: unknown): Versioned<PartialFeedback> {
  const parsedBody = feedbackFormDataSchema.parse(body);
  return {
    version: parsedBody.version === "" ? null : parsedBody.version,
    data: partialFeedbackSchema.parse({
      comment: parsedBody.comment_global ?? "",
      interests: preprocessFormData(parsedBody),
    }),
  };
}

export function getSavedResponse(
  request: Versioned<FeedbackRequest>,
  interest: Interest,
): { response: FeedbackResponse | undefined; comment?: string | undefined } {
  if (request.data.state === "sent" || request.data.state === "failed" || request.data.state === "new") {
    return { response: undefined };
  }
  return request.data.formData.interests?.[interest.id] ?? { response: undefined };
}

export function getRecipient(person: Person, currentUser: { email: string }) {
  switch (config().feedback_recipient) {
    case "person":
      return person.email;
    case "currentUser":
      return currentUser.email;
  }
}
