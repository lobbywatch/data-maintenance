import { randomBytes } from "node:crypto";
import { config } from "../config.ts";
import {
  completeFeedbackSchema,
  createFeedbackRequestSchema,
  feedbackFormDataSchema,
  partialFeedbackSchema,
  preprocessFormData,
  type CompleteFeedback,
  type FeedbackRequest,
  type FeedbackResponse,
  type PartialFeedback,
} from "./schema.ts";
import {
  InMemoryPersister,
  type FeedbackPersister,
  type Version,
  type Versioned,
} from "./persistence.ts";
import { Readable } from "node:stream";
import { getPerson } from "../lwdata/index.ts";
import { withMailer } from "./mail.ts";
import type { Interest, Person } from "../lwdata/schema.ts";
import { createLogger } from "../log.ts";
import { type User } from "../auth.ts";
import { MessageFormat } from "messageformat";
import { DraftFunctions } from "messageformat/functions";
const persister: FeedbackPersister = new InMemoryPersister();

const log = createLogger("feedback");
const TEMPLATES: Record<
  Person["type"],
  Record<Person["contactLanguage"], { subject: string; body: string }>
> = {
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
    fr: { subject: "Bonjour", body: "Bonjour\n\n{$link}" },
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

export function createSecretLink(request: FeedbackRequest): URL {
  return new URL(`/de/feedback/${request.requestId}/form`, config().base_url);
}

export function createViewLink(request: FeedbackRequest): URL {
  return new URL(`/de/feedback/${request.requestId}/view`, config().base_url);
}

export async function createFeedbackRequests(
  body: unknown,
): Promise<Array<Versioned<FeedbackRequest>>> {
  const parsedFormBody = createFeedbackRequestSchema.parse(body);
  const requests = Readable.from(parsedFormBody.persons)
    .map(
      async (person) => {
        const data: FeedbackRequest = {
          state: "new",
          requestId: generateRequestId(),
          personId: person.id,
          personType: person.type,
          createdAt: new Date().toISOString(),
        };
        return persister.save(data, "*");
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
  if (
    feedbackRequests.length === 0 ||
    feedbackRequests.some((request) => request.data.state !== "new")
  ) {
    log.warn("aborted sending feedback requests", {
      feedbackRequests: feedbackRequests.map((request) => ({
        requestId: request.data.requestId,
        version: request.version,
        state: request.data.state,
      })),
    });
    return;
  }

  await withMailer(async (sendMail) => {
    for (const feedbackRequest of feedbackRequests) {
      const secretLink = createSecretLink(feedbackRequest.data);
      const person = await getPerson(
        feedbackRequest.data.personId,
        feedbackRequest.data.personType,
      );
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

      const ts = new Date().toISOString();
      if (result.ok) {
        const updatedFeedbackRequest: FeedbackRequest = {
          ...feedbackRequest.data,
          state: "sent",
          sentAt: ts,
          updatedAt: ts,
        };
        await persister.save(updatedFeedbackRequest, feedbackRequest.version);
      } else {
        const updatedFeedbackRequest: FeedbackRequest = {
          ...feedbackRequest.data,
          state: "failed",
          updatedAt: ts,
          failedAt: ts,
          message: result.response,
        };
        await persister.save(updatedFeedbackRequest, feedbackRequest.version);
      }
    }
  });
}

export async function savePartialFeedback(
  feedbackRequest: Versioned<FeedbackRequest>,
  body: unknown,
): Promise<void> {
  if (
    feedbackRequest.data.state === "new" ||
    feedbackRequest.data.state === "failed"
  ) {
    throw new Error("request cannot be new or failed");
  }
  const feedback = parsePartialFeedback(body);
  const updatedRequest: FeedbackRequest = {
    ...feedbackRequest.data,
    state: "partial",
    updatedAt: new Date().toISOString(),
    form: feedback,
  };
  await saveFeedback(updatedRequest, feedbackRequest.version);
}

export async function saveCompleteFeedback(
  feedbackRequest: Versioned<FeedbackRequest>,
  body: unknown,
): Promise<void> {
  if (
    feedbackRequest.data.state === "new" ||
    feedbackRequest.data.state === "failed"
  ) {
    throw new Error("request cannot be new or failed");
  }
  const feedback = parseCompleteFeedback(body);
  const updatedRequest: FeedbackRequest = {
    ...feedbackRequest.data,
    state: "completed",
    updatedAt: new Date().toISOString(),
    form: feedback,
  };
  await saveFeedback(updatedRequest, feedbackRequest.version);
}

export async function getFeedbackRequest(
  requestId: string,
): Promise<Versioned<FeedbackRequest> | undefined> {
  return persister.get(requestId);
}

export async function getFeedbackRequests(): Promise<
  Array<Versioned<FeedbackRequest>>
> {
  return persister.getAll();
}

export function parseCompleteFeedback(body: unknown): CompleteFeedback {
  const parsedBody = feedbackFormDataSchema.parse(body);
  return completeFeedbackSchema.parse({
    comment: parsedBody.comment_global ?? "",
    interests: preprocessFormData(parsedBody),
  });
}

export function parsePartialFeedback(body: unknown): PartialFeedback {
  const parsedBody = feedbackFormDataSchema.parse(body);
  return partialFeedbackSchema.parse({
    comment: parsedBody.comment_global ?? "",
    interests: preprocessFormData(parsedBody),
  });
}

export async function saveFeedback(
  request: FeedbackRequest,
  version: Version,
): Promise<Versioned<FeedbackRequest>> {
  return persister.save(request, version);
}

export async function clearFeedbackRequests(): Promise<void> {
  persister.clear();
}

export function getSavedResponse(
  request: Versioned<FeedbackRequest>,
  interest: Interest,
): { response: FeedbackResponse | undefined; comment?: string | undefined } {
  if (
    request.data.state === "sent" ||
    request.data.state === "failed" ||
    request.data.state === "new"
  ) {
    return { response: undefined };
  }
  return request.data.form.interests?.[interest.id] ?? { response: undefined };
}

export function getRecipient(person: Person, currentUser: { email: string }) {
  switch (config().feedback_recipient) {
    case "person":
      return person.email;
    case "currentUser":
      return currentUser.email;
  }
}
