import * as assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formDataToRecord } from "./handlerUtils.js";

describe("formDataToRecord", () => {
  it("must aggregate multi-value form fields", () => {
    const formData = new FormData();
    formData.append("test", 1);
    formData.append("test", 2);
    formData.append("a", "foo");
    assert.deepStrictEqual(formDataToRecord(formData), {
      a: "foo",
      test: ["1", "2"],
    });
  });
});
