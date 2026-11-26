import { it, describe } from "node:test";
import { parseCompleteFeedback, parsePartialFeedback } from "./index.ts";
import * as assert from "node:assert/strict";
import { ZodError } from "zod";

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
