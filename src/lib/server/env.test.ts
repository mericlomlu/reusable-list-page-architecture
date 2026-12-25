import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { parseBackendApiUrl } from "./env.ts";

describe("parseBackendApiUrl", () => {
  test("rejects missing and blank values", () => {
    for (const value of [undefined, "", "  "]) {
      assert.throws(() => parseBackendApiUrl(value), {
        message: "BACKEND_API_URL is not set.",
      });
    }
  });

  test("rejects unusable URLs without repeating their value", () => {
    const marker = "marker-5b1d";
    for (const value of [
      marker,
      `/${marker}`,
      `//${marker}`,
      `ftp://${marker}`,
      `file:///${marker}`,
      `${marker}:8080`,
      `http://${marker}@localhost`,
      `http://user:${marker}@localhost`,
      `http://localhost?a=${marker}`,
      `http://localhost/#${marker}`,
      `http://${marker}?`,
      `http://${marker}#`,
    ]) {
      assert.throws(
        () => parseBackendApiUrl(value),
        (error: Error) =>
          error.message.startsWith("BACKEND_API_URL ") &&
          !error.message.includes(marker),
        value,
      );
    }
  });

  test("normalizes valid URLs", () => {
    for (const [value, expected] of [
      ["http://localhost:8080", "http://localhost:8080"],
      [" https://api.example.com/ ", "https://api.example.com"],
      ["https://api.example.com/base//", "https://api.example.com/base"],
      ["HTTP://LOCALHOST:80", "http://localhost"],
    ]) {
      assert.equal(parseBackendApiUrl(value), expected);
    }
  });
});
