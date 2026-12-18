import { it, describe, beforeEach, type Mock } from "node:test";
import {
  createFeedbackRequests,
  parsePartialFeedback,
  parseCompleteFeedback,
  savePartialFeedback,
  saveCompleteFeedback,
  generateRequestId,
  getRecipient,
} from "./index.ts";
import * as assert from "node:assert/strict";
import { ZodError } from "zod";
import { feedbackRequestSchema, type FeedbackRequest } from "./schema.ts";
import { setConfig } from "../config.ts";
import { setMailer, type Mailer } from "./mail.ts";
import {
  clearFeedbackRequests,
  getFeedbackRequest,
  getFeedbackRequests,
  InMemoryPersister,
  saveFeedback,
  setPersister,
  type Versioned,
} from "./persistence.ts";
import type { Person } from "../lwdata/schema.ts";

const defaultConfig = {
  base_url: "https://test.ch",
  db_user: "",
  db_password: "",
  db_host: "",
  oidc_server: "http://w.ch",
  oidc_client_id: "",
  oidc_client_secret: "",
  oidc_auth_secret:
    "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  smtp_user: "",
  smtp_password: "",
};

describe("parsePartialFeedback", () => {
  it("must parse a correct form payload", () => {
    const formData = {
      response_14870: "ok",
      comment_14870: "",
      response_15628: "wrong",
      comment_15628: "",
      comment_7957: "", // textarea fields always show up, even if empty
      version: "",
    };

    const parsed = parsePartialFeedback(formData);

    assert.deepStrictEqual(parsed, {
      version: null,
      data: {
        comment: "",
        interests: {
          14870: { response: "ok" },
          15628: { response: "wrong", comment: "" },
        },
      },
    });
  });
});

describe("parseCompleteFeedback", () => {
  it("must parse a correct form payload", () => {
    const formData = {
      response_14870: "ok",
      comment_14870: "",
      response_15628: "wrong",
      comment_15628: "haha",
      comment_7957: "", // textarea fields always show up, even if empty
      comment_global: "good stuff",
      version: "17",
    };

    const parsed = parseCompleteFeedback(formData);

    assert.deepStrictEqual(parsed, {
      version: "17",
      data: {
        comment: "good stuff",
        interests: {
          14870: { response: "ok" },
          15628: { response: "wrong", comment: "haha" },
        },
      },
    });
  });

  const invalidFormData = [
    {
      version: "1",
      response_15628: "wrong",
      comment_15628: "",
    },
    {
      response_15628: "ok",
      comment_15628: "",
    },
  ];
  for (const formData of invalidFormData) {
    it(`must throw when given invalid form data: ${JSON.stringify(formData)}`, () => {
      assert.throws(() => parseCompleteFeedback(formData), ZodError);
    });
  }
});

describe("createFeedbackRequests", () => {
  const testCases = [
    {
      formData: {
        personIds: ["20", "49"],
        type_20: "mp",
        type_49: "mp",
      },
      expectedResult: [
        { state: "new", personId: 20, personType: "mp" },
        { state: "new", personId: 49, personType: "mp" },
      ],
    },
  ];

  for (const { formData, expectedResult } of testCases) {
    it(`must create valid feedback requests`, async () => {
      // FIXME
      setPersister(new InMemoryPersister());
      const reqs = await createFeedbackRequests(formData);
      assert.partialDeepStrictEqual(
        reqs.map((req) => req.data),
        expectedResult,
      );
      assert.doesNotThrow(() =>
        feedbackRequestSchema.array().parse(reqs.map((r) => r.data)),
      );
    });
  }
});

// TODO check for template language
describe("sendFeedbackRequests", async () => {
  beforeEach(() => {
    clearFeedbackRequests();
  });

  it("must send one mail per request", async (tc) => {
    tc.mock.module("../lwdata/index.ts", {
      exports: {
        db: tc.mock.fn(),
        getPerson: (id: number) => {
          return Promise.resolve({
            type: "mp",
            contactLanguage: id === 49 ? "fr" : "de",
          });
        },
      },
    });

    setMailer({
      open(): void {
        //nop
      },
      close(): void {
        //nop
      },
      async send(): Promise<
        { ok: true; messageId: string } | { ok: false; response: string }
      > {
        return { ok: true, messageId: "something" };
      },
    });
    setConfig(defaultConfig);

    const { sendFeedbackRequests, createFeedbackRequests } = await import(
      `./index.ts?${tc.name}`
    );

    // FIXME
    setPersister(new InMemoryPersister());
    const user = {
      email: "user@user.ch",
    };

    await createFeedbackRequests({
      personIds: ["20", "49"],
      type_20: "mp",
      type_49: "mp",
    });
    const deadline = new Date();
    const requests = await getFeedbackRequests();
    await sendFeedbackRequests(user, deadline, requests);
    const updatedRequests = await getFeedbackRequests();

    assert.partialDeepStrictEqual(updatedRequests, [
      {
        data: { state: "sent", personId: 20 },
        version: null,
      },
      {
        data: { state: "sent", personId: 49 },
        version: null,
      },
    ] satisfies Array<Versioned<Partial<FeedbackRequest>>>);
  });

  it("must not send mail for states other than new", async (tc) => {
    tc.mock.module("../lwdata/index.ts", {
      exports: {
        db: tc.mock.fn(),
        getPerson: () => Promise.resolve({ type: "mp", contactLanguage: "de" }),
      },
    });

    const mockMailer: Mailer = {
      open(): void {
        //nop
      },
      close(): void {
        //nop
      },
      send: tc.mock.fn(),
    };
    setMailer(mockMailer);
    setConfig(defaultConfig);

    const { sendFeedbackRequests } = await import(`./index.ts?${tc.name}`);

    // FIXME
    setPersister(new InMemoryPersister());
    const user = {
      email: "user@user.ch",
    };

    const id = generateRequestId();
    await saveFeedback(
      {
        state: "sent",
        personId: 23,
        personType: "lobbyist",
        id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        sentAt: new Date().toISOString(),
      },
      "TODO",
    );
    const deadline = new Date();
    const requests = await getFeedbackRequests();
    await sendFeedbackRequests(user, deadline, requests);
    const updatedRequests = await getFeedbackRequests();

    assert.equal((mockMailer.send as Mock<Mailer["send"]>).mock.callCount(), 0);
    assert.partialDeepStrictEqual(updatedRequests, [
      {
        data: { state: "sent", personId: 23, id },
        version: "TODO",
      },
    ] satisfies Array<Versioned<Partial<FeedbackRequest>>>);
  });
});

describe("savePartialFeedback", async () => {
  await it("must update existing request with new responses", async () => {
    const body = {
      version: "1",
      response_14870: "ok",
      comment_14870: "",
      response_14155: "ok",
      comment_14155: "",
      comment_15628: "",
      comment_global: "global",
    };
    const id = generateRequestId();
    const request: FeedbackRequest = {
      state: "sent",
      personId: 123,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      personType: "mp",
      sentAt: new Date().toISOString(),
    };

    // FIXME
    setPersister(new InMemoryPersister());
    await savePartialFeedback({ data: request, version: "TODO" }, body);

    const updatedRequest = await getFeedbackRequest(id);
    assert.partialDeepStrictEqual(updatedRequest, {
      version: "1",
      data: {
        id: id,
        state: "partial",
        formData: {
          comment: "global",
          interests: { 14870: { response: "ok" }, 14155: { response: "ok" } },
        },
      },
    });
  });
});

describe("saveCompleteFeedback", async () => {
  await it("must update existing request with new responses", async () => {
    const body = {
      version: "2",
      response_14870: "ok",
      comment_14870: "",
      response_14155: "ok",
      comment_14155: "",
      response_15628: "wrong",
      comment_15628: "some stuff",
      comment_global: "go away",
    };
    const id = generateRequestId();
    const request: FeedbackRequest = {
      state: "sent",
      personId: 123,
      id: id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      personType: "mp",
      sentAt: new Date().toISOString(),
    };

    // FIXME
    setPersister(new InMemoryPersister());
    await saveCompleteFeedback({ data: request, version: "TODO" }, body);

    const updatedRequest = await getFeedbackRequest(id);
    assert.partialDeepStrictEqual(updatedRequest, {
      version: "2",
      data: {
        id: id,
        state: "completed",
        formData: {
          comment: "go away",
          interests: {
            14870: { response: "ok" },
            14155: { response: "ok" },
            15628: { response: "wrong", comment: "some stuff" },
          },
        },
      },
    });
  });
});

describe("getRecipient", () => {
  const person: Person = {
    email: "person@person.ch",
    type: "mp",
    id: 0,
    firstName: "",
    lastName: "",
    contactLanguage: "de",
  };

  const user = { email: "user@user.ch" };

  it("must return current user's email if config is set to 'currentUser'", () => {
    setConfig({
      ...defaultConfig,
      feedback_recipient: "currentUser",
    });

    assert.equal(getRecipient(person, user), "user@user.ch");
  });

  it("must return person's email if config is set to 'person'", () => {
    setConfig({
      ...defaultConfig,
      feedback_recipient: "person",
    });

    assert.equal(getRecipient(person, user), "person@person.ch");
  });
});
