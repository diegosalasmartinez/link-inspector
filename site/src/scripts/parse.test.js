import { describe, expect, it } from "vitest";
import { parseUrl, safeDecode } from "./parse.js";

describe("safeDecode", () => {
  it("decodes valid escapes once", () => {
    expect(safeDecode("hello%20world%2521")).toBe("hello world%21");
  });

  it("returns the entire input unchanged for a stray percent sign", () => {
    const raw = "https://a.com/?q=100%";
    expect(safeDecode(raw)).toBe(raw);
  });
});

describe("parseUrl", () => {
  it("keeps all five UTM parameters in input order", () => {
    const raw =
      "https://a.com/?utm_source=newsletter&utm_medium=email&utm_campaign=launch&utm_term=summer&utm_content=banner";

    expect(parseUrl(raw).params).toEqual([
      ["utm_source", "newsletter"],
      ["utm_medium", "email"],
      ["utm_campaign", "launch"],
      ["utm_term", "summer"],
      ["utm_content", "banner"],
    ]);
  });

  it("encodes a plain URL with no query string", () => {
    const raw = "https://a.com/path";
    const { url, encoded, decoded, isEncoded, params } = parseUrl(raw);

    expect(url.href).toBe(raw);
    expect(encoded).toBe("https%3A%2F%2Fa.com%2Fpath");
    expect(decoded).toBe(raw);
    expect(isEncoded).toBe(false);
    expect(params).toEqual([]);
  });

  it.each(["not a url", "", "http://"])("rejects invalid input %j", (raw) => {
    expect(() => parseUrl(raw)).toThrow();
  });

  it("accepts a query value containing a stray percent sign", () => {
    const raw = "https://a.com/?q=100%";
    const { decoded, isEncoded, params } = parseUrl(raw);

    expect(decoded).toBe(raw);
    expect(isEncoded).toBe(false);
    expect(params).toEqual([["q", "100%"]]);
  });

  it("keeps repeated parameters in order", () => {
    expect(parseUrl("https://a.com/?a=1&a=2").params).toEqual([
      ["a", "1"],
      ["a", "2"],
    ]);
  });

  it("falls back to the decoded text for a fully encoded URL", () => {
    const raw = "https%3A%2F%2Fa.com%2F%3Futm_source%3Dx";
    const { url, decoded, isEncoded, params } = parseUrl(raw);

    expect(decoded).toBe("https://a.com/?utm_source=x");
    expect(url.href).toBe(decoded);
    expect(isEncoded).toBe(true);
    expect(params).toEqual([["utm_source", "x"]]);
  });

  it("keeps the nested query inside the redirect parameter", () => {
    const raw =
      "https://a.com/?redirect=https%3A%2F%2Fb.com%2F%3Fx%3D1%26y%3D2";
    const { url, isEncoded, params } = parseUrl(raw);

    expect(url.href).toBe(raw);
    expect(isEncoded).toBe(true);
    expect(params).toEqual([["redirect", "https://b.com/?x=1&y=2"]]);
  });

  it("decodes a double-encoded value only once", () => {
    const { decoded, params } = parseUrl("https://a.com/?q=a%2520b");

    expect(decoded).toBe("https://a.com/?q=a%20b");
    expect(params).toEqual([["q", "a%20b"]]);
  });

  it("treats + as a space only in query parameters and %2B as a literal +", () => {
    const { decoded, params } = parseUrl("https://a.com/?q=C%2B%2B+guide");

    expect(decoded).toBe("https://a.com/?q=C+++guide");
    expect(params).toEqual([["q", "C++ guide"]]);
  });

  it("preserves Unicode and emoji in query values", () => {
    expect(parseUrl("https://a.com/?q=café☕").params).toEqual([
      ["q", "café☕"],
    ]);
  });

  it("keeps the fragment separate from the query", () => {
    const { url, params } = parseUrl("https://a.com/?a=1#section?b=2&c=3");

    expect(url.hash).toBe("#section?b=2&c=3");
    expect(params).toEqual([["a", "1"]]);
  });
});
