import { it, describe } from "node:test";
import * as assert from "node:assert/strict";
import {
  createFeedbackRequestSchema,
  dbRowToObjCodec,
  feedbackFormDataSchema,
  type FeedbackRequestTable,
  type SentFeedbackRequest,
} from "./schema.ts";
import { ZodError } from "zod";
import type { Versioned } from "./persistence.ts";

describe("feedbackFormDataSchema", () => {
  const testCases = [
    { formData: { version: "1" } },
    {
      formData: {
        version: "10",
        response_14870: "ok",
        comment_14870: "",
        comment_14155: "",
        comment_15628: "",
        comment_7957: "",
        comment_2527: "",
        comment_global: "some comment",
      },
    },
  ];

  for (const testCase of testCases) {
    it(`must parse ${JSON.stringify(testCase.formData)} correctly`, () => {
      feedbackFormDataSchema.parse(testCase.formData);
    });
  }
});

describe("createFeedbackRequestSchema", () => {
  const testCases: {
    formData: { personId: "34"; type_34: "mp" };
    expectedObject: [{ id: 34; type: "mp" }];
  }[] = [];

  for (const testCase of testCases) {
    it(`must parse ${JSON.stringify(testCase.formData)} as ${JSON.stringify(testCase.expectedObject)}`, () => {
      const obj = createFeedbackRequestSchema.parse(testCase.formData);
      assert.deepStrictEqual(obj, testCase.expectedObject);
    });
  }

  const invalidFormData = [
    { personIds: ["21"], type_20: "mp" },
    { personIds: ["20"], type_20: "m" },
    { personIds: ["20"] },
  ];
  for (const formData of invalidFormData) {
    it(`must throw when given invalid form data: ${JSON.stringify(formData)}`, async () => {
      assert.throws(
        () => createFeedbackRequestSchema.parse(formData),
        ZodError,
      );
    });
  }
});

describe("dbRowToObjCodec", () => {
  it("must convert row to obj", () => {
    const obj: Versioned<SentFeedbackRequest> = {
      version: null,
      data: {
        state: "sent",
        personId: 425,
        personType: "mp",
        id: "a5311f8d995f05af2b8fa43ffb7619c12de9f3aa75e09d48ff697889f6860f4b",
        createdAt: new Date("2026-12-19T19:08:47.000Z"),
        sentAt: new Date("2026-12-19T19:08:47.151Z"),
        updatedAt: new Date("2026-12-19T19:08:47.151Z"),
      },
    };

    const row = dbRowToObjCodec.encode(obj);

    assert.deepStrictEqual(row, {
      id: Buffer.from(obj.data.id, "hex"),
      personId: 425,
      personType: "mp",
      state: "sent",
      formData: null,
      version: 1,
      createdAt: obj.data.createdAt,
      updatedAt: obj.data.updatedAt,
      sentAt: obj.data.sentAt,
      failedAt: null,
      message: null,
    } satisfies FeedbackRequestTable);
  });

  it("must convert obj to row", () => {
    const obj: FeedbackRequestTable = {
      id: Buffer.from(
        "a5311f8d995f05af2b8fa43ffb7619c12de9f3aa75e09d48ff697889f6860f4b",
        "hex",
      ),
      personId: 425,
      personType: "mp",
      state: "sent",
      formData: null,
      version: 1,
      failedAt: null,
      message: null,
      createdAt: new Date("2026-12-19T19:08:47.000Z"),
      sentAt: new Date("2026-12-19T19:08:47.151Z"),
      updatedAt: new Date("2026-12-19T19:08:47.151Z"),
    };

    const row = dbRowToObjCodec.decode(obj);

    assert.deepStrictEqual(row, {
      version: "1",
      data: {
        state: "sent",
        personId: 425,
        personType: "mp",
        id: "a5311f8d995f05af2b8fa43ffb7619c12de9f3aa75e09d48ff697889f6860f4b",
        createdAt: obj.createdAt,
        updatedAt: obj.updatedAt,
        sentAt: obj.sentAt,
      },
    });
  });
});
