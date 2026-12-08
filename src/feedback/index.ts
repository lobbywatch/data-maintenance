import { randomBytes } from "node:crypto";
import { get } from "../config.ts";
import {
  completeFeedbackSchema,
  createFeedbackRequestSchema,
  partialFeedbackSchema,
  type CompleteFeedback,
  type FeedbackRequest,
  type PartialFeedback,
} from "./schema.ts";
import {
  InMemoryPersister,
  type FeedbackPersister,
  type Version,
  type Versioned,
} from "./persistence.ts";

const persister: FeedbackPersister = new InMemoryPersister();

export async function getFeedbackRequestText(secretLink: URL): Promise<string> {
  // TODO
  return `Guten Tag,\n\nWir möchten Sie bitten, zu folgenden Interessenbindungen Stellung zu nehmen: ${secretLink}.\n\nFreundliche Grüsse`;
}

export function createSecretLink(request: FeedbackRequest): URL {
  return new URL(`/de/feedback/${request.requestId}/form`, get("base_url"));
}

export function createViewLink(request: FeedbackRequest): URL {
  return new URL(`/de/feedback/${request.requestId}/view`, get("base_url"));
}

export async function createFeedbackRequest(
  body: unknown,
): Promise<FeedbackRequest> {
  const req = createFeedbackRequestSchema.parse(body);
  const randomString = randomBytes(32).toString("hex");
  const feedbackRequest: FeedbackRequest = {
    state: "new",
    requestId: randomString,
    personId: req.personId,
    personType: "mp", // TODO
    createdAt: new Date().toISOString(),
  };
  await persister.save(feedbackRequest, "TODO");
  return feedbackRequest;
}

export async function savePartialFeedback(
  feedbackRequest: Versioned<FeedbackRequest>,
  body: unknown,
): Promise<void> {
  if (feedbackRequest.data.state === "new") {
    throw new Error("request cannot be new or failed");
  }
  const feedback = parsePartialFeedback(body);
  const updatedRequest: FeedbackRequest = {
    ...feedbackRequest.data,
    state: "partial",
    updatedAt: new Date().toISOString(),
    feedback,
  };
  await saveFeedback(updatedRequest, feedbackRequest.version);
}

export async function saveCompleteFeedback(
  feedbackRequest: Versioned<FeedbackRequest>,
  body: unknown,
): Promise<void> {
  if (feedbackRequest.data.state === "new") {
    throw new Error("request cannot be new or failed");
  }
  const feedback = parseCompleteFeedback(body);
  const updatedRequest: FeedbackRequest = {
    ...feedbackRequest.data,
    state: "complete",
    updatedAt: new Date().toISOString(),
    feedback,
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
  return completeFeedbackSchema.parse(body);
}

export function parsePartialFeedback(body: unknown): PartialFeedback {
  return partialFeedbackSchema.parse(body);
}

export async function saveFeedback(
  request: FeedbackRequest,
  version: Version,
): Promise<Versioned<FeedbackRequest>> {
  return persister.save(request, version);
}
