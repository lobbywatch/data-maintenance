import { it, describe, beforeEach, type Mock } from "node:test";
import {
  createFeedbackRequests,
  parsePartialFeedback,
  parseCompleteFeedback,
  clearFeedbackRequests,
  savePartialFeedback,
  getFeedbackRequest,
  saveCompleteFeedback,
} from "./index.ts";
import * as assert from "node:assert/strict";
import { ZodError } from "zod";
import { type FeedbackRequest } from "./schema.ts";
import { setConfig } from "../config.ts";
import { setMailer, type Mailer } from "./mail.ts";
import type { Versioned } from "./persistence.ts";

describe("parsePartialFeedback", () => {
  it("must parse a correct form payload", () => {
    const formData = {
      response_14870: "ok",
      comment_14870: "",
      response_15628: "wrong",
      comment_15628: "",
      comment_7957: "", // textarea fields always show up, even if empty
    };

    const parsed = parsePartialFeedback(formData);

    assert.deepStrictEqual(parsed, {
      14870: { response: "ok" },
      15628: { response: "wrong", comment: "" },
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
    };

    const parsed = parseCompleteFeedback(formData);

    assert.deepStrictEqual(parsed, {
      14870: { response: "ok" },
      15628: { response: "wrong", comment: "haha" },
    });
  });

  const invalidFormData = [
    {
      response_15628: "wrong",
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
        { personId: 20, personType: "mp" },
        { personId: 49, personType: "mp" },
      ],
    },
    {
      formData: { personIds: "20", type_20: "mp" },
      expectedResult: [{ personId: 20, personType: "mp" }],
    },
  ];
  for (const { formData, expectedResult } of testCases) {
    it(`must parse valid form data: ${JSON.stringify(formData)}`, async () => {
      const reqs = await createFeedbackRequests(formData);
      assert.partialDeepStrictEqual(
        reqs.map((req) => req.data),
        expectedResult,
      );
    });
  }

  const invalidFormData = [
    { personIds: ["21"], type_20: "mp" },
    { personIds: ["20"], type_20: "m" },
    { personIds: ["20"] },
  ];
  for (const formData of invalidFormData) {
    it(`must throw when given invalid form data: ${JSON.stringify(formData)}`, async () => {
      await assert.rejects(() => createFeedbackRequests(formData), ZodError);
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
      async send(_mail: {
        to: string;
        from: string;
        subject: string;
        text: string;
        replyTo?: string | undefined;
      }): Promise<
        { ok: true; messageId: string } | { ok: false; response: string }
      > {
        return { ok: true, messageId: "something" };
      },
    });
    setConfig({
      base_url: "https://test.ch",
      db_user: "",
      db_password: "",
      db_host: "",
      oidc_server: "http://w.ch",
      oidc_client_id: "",
      smtp_user: "",
      smtp_pass: "",
    });

    const {
      sendFeedbackRequests,
      createFeedbackRequests,
      getFeedbackRequests,
    } = await import(`./index.ts?${tc.name}`);

    const mail = {
      recipient: "rcpt@mail.org",
      sender: "sender@mail.org",
    };

    await createFeedbackRequests({
      personIds: ["20", "49"],
      type_20: "mp",
      type_49: "mp",
    });
    const requests = await getFeedbackRequests();
    await sendFeedbackRequests(mail, requests);
    const updatedRequests = await getFeedbackRequests();

    assert.partialDeepStrictEqual(updatedRequests, [
      {
        data: { state: "sent", personId: 20 },
        version: "*",
      },
      {
        data: { state: "sent", personId: 49 },
        version: "*",
      },
    ] satisfies Array<Versioned<Partial<FeedbackRequest>>>);
  });

  it("must not send mail for states other than new", async (tc) => {
    tc.mock.module("../lwdata/index.ts", {
      exports: {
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
    setConfig({
      base_url: "https://test.ch",
      db_user: "",
      db_password: "",
      db_host: "",
      oidc_server: "http://w.ch",
      oidc_client_id: "",
      smtp_user: "",
      smtp_pass: "",
    });

    const { saveFeedback, sendFeedbackRequests, getFeedbackRequests } =
      await import(`./index.ts?${tc.name}`);

    const mail = {
      recipient: "rcpt@mail.org",
      sender: "sender@mail.org",
    };

    await saveFeedback(
      {
        state: "sent",
        personId: 23,
        personType: "lobbyist",
        requestId: "123",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        sentAt: new Date().toISOString(),
      },
      "TODO",
    );
    const requests = await getFeedbackRequests();
    await sendFeedbackRequests(mail, requests);
    const updatedRequests = await getFeedbackRequests();

    assert.equal((mockMailer.send as Mock<Mailer["send"]>).mock.callCount(), 0);
    assert.partialDeepStrictEqual(updatedRequests, [
      {
        data: { state: "sent", personId: 23, requestId: "123" },
        version: "TODO",
      },
    ] satisfies Array<Versioned<Partial<FeedbackRequest>>>);
  });
});

describe("savePartialFeedback", async () => {
  await it("must update existing request with new responses", async () => {
    const body = {
      response_14870: "ok",
      comment_14870: "",
      response_14155: "ok",
      comment_14155: "",
      comment_15628: "",
    };
    const request: FeedbackRequest = {
      state: "sent",
      personId: 123,
      requestId: "asd",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      personType: "mp",
      sentAt: new Date().toISOString(),
    };

    await savePartialFeedback({ data: request, version: "TODO" }, body);

    const updatedRequest = await getFeedbackRequest("asd");
    assert.partialDeepStrictEqual(updatedRequest, {
      data: {
        state: "partial",
        feedback: { 14870: { response: "ok" }, 14155: { response: "ok" } },
      },
    });
  });
});

describe("saveCompleteFeedback", async () => {
  await it("must update existing request with new responses", async () => {
    const body = {
      response_14870: "ok",
      comment_14870: "",
      response_14155: "ok",
      comment_14155: "",
      response_15628: "wrong",
      comment_15628: "some stuff",
    };
    const request: FeedbackRequest = {
      state: "sent",
      personId: 123,
      requestId: "asd",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      personType: "mp",
      sentAt: new Date().toISOString(),
    };

    await saveCompleteFeedback({ data: request, version: "TODO" }, body);

    const updatedRequest = await getFeedbackRequest("asd");
    assert.partialDeepStrictEqual(updatedRequest, {
      data: {
        state: "complete",
        feedback: {
          14870: { response: "ok" },
          14155: { response: "ok" },
          15628: { response: "wrong", comment: "some stuff" },
        },
      },
    });
  });
});
