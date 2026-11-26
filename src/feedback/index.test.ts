import { it, describe } from "node:test";
import {
  createFeedbackRequests,
  parsePartialFeedback,
  parseCompleteFeedback,
} from "./index.ts";
import * as assert from "node:assert/strict";
import { ZodError } from "zod";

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
