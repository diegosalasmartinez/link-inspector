// decodeURIComponent throws on malformed sequences (a stray "%" in the URL),
// which shouldn't make an otherwise valid URL look invalid.
export const safeDecode = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export const parseUrl = (raw) => {
  const encoded = encodeURIComponent(raw);
  const decoded = safeDecode(raw);

  // Parse the URL exactly as pasted so nested encoded values (%3F, %26, %3D
  // inside a param) stay inside their own param instead of leaking into the
  // top level query string. Only fall back to the decoded text when the raw
  // input isn't a valid URL on its own (e.g. a fully percent-encoded URL).
  let url;
  try {
    url = new URL(raw);
  } catch {
    url = new URL(decoded);
  }

  const isEncoded = decoded !== raw;
  const params = Array.from(url.searchParams.entries());
  return { url, encoded, decoded, isEncoded, params };
};
