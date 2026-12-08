import { feedbackRequestSchema, type FeedbackRequest } from "./schema.ts";

export type Version = null | string;

export type Versioned<T> = {
  version: Version;
  data: T;
};

export interface FeedbackPersister {
  get(id: string): Promise<Versioned<FeedbackRequest> | undefined>;
  getAll(): Promise<Array<Versioned<FeedbackRequest>>>;
  save(
    request: FeedbackRequest,
    version: Version,
  ): Promise<Versioned<FeedbackRequest>>;
  clear(): Promise<void>;
}

export class InMemoryPersister implements FeedbackPersister {
  FEEDBACK_REQUESTS = new Map<string, Versioned<FeedbackRequest>>();

  async save(
    request: FeedbackRequest,
    version: Version,
  ): Promise<Versioned<FeedbackRequest>> {
    feedbackRequestSchema.parse(request);
    if (
      request.state === "new" &&
      this.FEEDBACK_REQUESTS.has(request.requestId)
    ) {
      throw new Error("request already saved");
    } else if (request.state === "new") {
      return this.#save(request, version);
    } else {
      const updatedRequest: FeedbackRequest = {
        ...request,
        updatedAt: new Date().toISOString(),
      };
      return this.#save(updatedRequest, version);
    }
  }

  #save(request: FeedbackRequest, version: Version) {
    const versionedRequest = {
      version: version,
      data: feedbackRequestSchema.parse(request),
    };
    this.FEEDBACK_REQUESTS.set(request.requestId, versionedRequest);
    return versionedRequest;
  }

  async get(id: string): Promise<Versioned<FeedbackRequest> | undefined> {
    return this.FEEDBACK_REQUESTS.get(id);
  }

  async getAll() {
    return this.FEEDBACK_REQUESTS.values().toArray();
  }

  async clear(): Promise<void> {
    this.FEEDBACK_REQUESTS.clear();
  }
}
