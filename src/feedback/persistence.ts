import type { Kysely } from "kysely";
import type { Database, FeedbackRequestTable } from "../lwdata/types.ts";
import {
  feedbackRequestSchema,
  type CompletedFeedbackRequest,
  type FailedFeedbackRequest,
  type FeedbackRequest,
  type NewFeedbackRequest,
  type PartialFeedbackRequest,
  type SentFeedbackRequest,
} from "./schema.ts";
import { createLogger } from "../log.ts";
import { config } from "../config.ts";
import { db } from "../lwdata/index.ts";

const log = createLogger("persistence");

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
  delete(id: string, version: Version): Promise<void>;
  clear(): Promise<void>;
}

export class InMemoryPersister implements FeedbackPersister {
  FEEDBACK_REQUESTS = new Map<string, Versioned<FeedbackRequest>>();
  #log: import("winston").Logger;

  constructor() {
    this.#log = createLogger(InMemoryPersister.name);
    this.#log.debug("persister created");
  }

  async save(
    request: FeedbackRequest,
    version: Version,
  ): Promise<Versioned<FeedbackRequest>> {
    if (request.state === "new" && this.FEEDBACK_REQUESTS.has(request.id)) {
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
    this.FEEDBACK_REQUESTS.set(request.id, versionedRequest);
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
  async delete(id: string): Promise<void> {
    this.FEEDBACK_REQUESTS.delete(id);
  }
}

export class DbPersister implements FeedbackPersister {
  #db: () => Kysely<Database>;
  #log: import("winston").Logger;

  constructor(db: () => Kysely<Database>) {
    this.#db = db;
    this.#log = createLogger(DbPersister.name);
    this.#log.debug("persister created");
  }

  #rowToObject(row: FeedbackRequestTable): Versioned<FeedbackRequest> {
    switch (row.state) {
      case "new":
        return {
          version: String(row.version),
          data: feedbackRequestSchema.parse({
            state: "new",
            personId: row.personId,
            personType: row.personType,
            id: row.id.toString("hex"),
            createdAt: row.createdAt.toISOString(),
          } satisfies NewFeedbackRequest),
        };

      case "sent":
        return {
          version: String(row.version),
          data: feedbackRequestSchema.parse({
            state: "sent",

            personId: row.personId,
            personType: row.personType,
            id: row.id.toString("hex"),
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt!.toISOString(),
            sentAt: row.sentAt!.toISOString(),
          } satisfies SentFeedbackRequest),
        };
      case "failed":
        return {
          version: String(row.version),
          data: feedbackRequestSchema.parse({
            state: "failed",
            personId: row.personId,
            personType: row.personType,
            id: row.id.toString("hex"),
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt!.toISOString(),
            failedAt: row.sentAt!.toISOString(),
            message: row.message!,
          } satisfies FailedFeedbackRequest),
        };
      case "partial":
        return {
          version: String(row.version),
          data: feedbackRequestSchema.parse({
            state: "partial",
            personId: row.personId,
            personType: row.personType,
            id: row.id.toString("hex"),
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt!.toISOString(),
            sentAt: row.sentAt!.toISOString(),
            formData: row.formData!,
          } satisfies PartialFeedbackRequest),
        };
      case "completed":
        return {
          version: String(row.version),
          data: feedbackRequestSchema.parse({
            state: "completed",
            personId: row.personId,
            personType: row.personType,
            id: row.id.toString("hex"),
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt!.toISOString(),
            sentAt: row.sentAt!.toISOString(),
            formData: row.formData!,
          } satisfies CompletedFeedbackRequest),
        };
    }
  }

  #objectToRow(
    obj: FeedbackRequest,
    version: NonNullable<Version>,
  ): FeedbackRequestTable {
    return { version: parseInt(version), ...obj, id: Buffer.from(obj.id) };
  }

  // FIXME get vs find
  async get(id: string): Promise<Versioned<FeedbackRequest> | undefined> {
    const row = await this.#db()
      .selectFrom("feedback_requests")
      .selectAll()
      .where(({ eb, fn, val }) => eb("id", "=", fn("unhex", [val(id)])))
      .executeTakeFirst();
    if (!row) {
      return;
    }
    return this.#rowToObject(row);
  }

  async getAll(): Promise<Array<Versioned<FeedbackRequest>>> {
    const rows = await this.#db()
      .selectFrom("feedback_requests")
      .select(({ fn }) => [
        "state",
        fn<string>("hex", ["id"]).as("id"),
        "createdAt",
        "updatedAt",
        "sentAt",
        "failedAt",
        "message",
        "formData",
        "personId",
        "personType",
      ])
      .execute();

    return rows.map((row) => this.#rowToObject(row));
  }

  async save(
    request: FeedbackRequest,
    version: Version,
  ): Promise<Versioned<FeedbackRequest>> {
    if (version === null) {
      const row = this.#objectToRow(request, "1");
      console.log("insert row", row);
      await this.#db()
        .insertInto("feedback_requests")
        .values(({ fn, val }) => ({ ...row, id: fn("unhex", [val(row.id)]) }))
        .execute();
    } else {
      const oldVersion = parseInt(version);
      if (Number.isNaN(oldVersion)) {
        throw new Error("version is NaN");
      }
      const nextVersion = oldVersion + 1;
      const row = this.#objectToRow(request, String(nextVersion));
      delete row.id;
      console.log("update row", row);
      await this.#db()
        .updateTable("feedback_requests")
        .set(row)
        .where("version", "=", oldVersion)
        .where(({ eb, fn, val }) =>
          eb("id", "=", fn("unhex", [val(request.id)])),
        )
        .execute();
    }
    const r = await this.get(request.id);
    if (!r) {
      throw new Error("must not happen");
    }
    return r;
  }

  async delete(id: string, version: NonNullable<Version>): Promise<void> {
    await this.#db()
      .deleteFrom("feedback_requests")
      .where(({ eb, and, fn, val }) =>
        and([
          eb("id", "=", fn("unhex", [val(id)])),
          eb("version", "=", parseInt(version)),
        ]),
      )
      .execute();
  }

  clear(): Promise<void> {
    throw new Error("Method not implemented.");
  }
}

let _persister: FeedbackPersister;

/**
 * For tests
 */
export function setPersister(persister: FeedbackPersister): void {
  if (_persister) {
    log.warn("overwriting existing persister");
  }
  _persister = persister;
}

export function createPersister(): void {
  if (_persister) {
    throw new Error("persister already created");
  }

  if (config().persistence === "db") {
    _persister = new DbPersister(db);
  } else {
    _persister = new InMemoryPersister();
  }
}

function persister(): FeedbackPersister {
  if (_persister) {
    return _persister;
  }
  throw new Error("must call createPersister first");
}

export async function getFeedbackRequest(
  id: string,
): Promise<Versioned<FeedbackRequest> | undefined> {
  return persister().get(id);
}

export async function getFeedbackRequests(): Promise<
  Array<Versioned<FeedbackRequest>>
> {
  return persister().getAll();
}
export async function saveFeedback(
  request: FeedbackRequest,
  version: Version,
): Promise<Versioned<FeedbackRequest>> {
  return persister().save(request, version);
}

export async function clearFeedbackRequests(): Promise<void> {
  persister().clear();
}
