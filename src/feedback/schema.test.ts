import { it, describe, beforeEach, type Mock } from "node:test";
import { feedbackFormDataSchema } from "./schema.ts";

describe("feedbackFormDataSchema", () => {
  const testCases = [
    { formData: {} },
    {
      formData: {
        response_14870: "ok",
        comment_14870: "",
        comment_14155: "",
        comment_15628: "",
        comment_7957: "",
        comment_2527: "",
      },
    },
  ];

  for (const testCase of testCases) {
    it(`must parse ${JSON.stringify(testCase.formData)} correctly`, () => {
      feedbackFormDataSchema.parse(testCase.formData);
    });
  }
});
