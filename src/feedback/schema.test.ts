import { it, describe } from "node:test";
import * as assert from "node:assert/strict";
import {
  createFeedbackRequestSchema,
  feedbackFormDataSchema,
} from "./schema.ts";
import { ZodError } from "zod";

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
