/**
 * Parses an HTML string with <p> and <br> tags into
 * an array of { headline, paragraph } objects.
 *
 * @param {string} html - The HTML content to parse.
 * @returns {Array<{ headline: string, paragraph: string }>}
 */
export const parseHtmlProfile = (html) => {
  if (typeof html !== "string") {
    throw new Error("Input must be a string");
  }

  const result = [];
  // Match <p> blocks, allowing attributes on the tag
  let paragraphBlocks = html.match(/<p\b[^>]*>(.*?)<\/p>/gis);

  // If no <p> blocks, fall back to treating the whole content as one block
  if (!paragraphBlocks) paragraphBlocks = [html];

  for (const block of paragraphBlocks) {
    // Clean <p> tags and newline escapes
    // Normalize: remove surrounding <p ...> tags if present, keep <br>, drop other tags
    const inner = block
      .replace(/^<p[^>]*>/i, "")
      .replace(/<\/p>$/i, "")
      .replace(/\\n/g, "")
      .trim()
      .replace(/<(?!br\b)[^>]+>/gi, "");

    // Primary split by <br>
    const parts = inner
      .split(/<br\s*\/?\>/i)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      const headline = parts[0].replace(/:$/, "");
      const paragraph = parts.slice(1).join(" ").trim();
      if (paragraph) result.push({ headline, paragraph });
      continue;
    }

    // Fallback: split by first colon to derive headline
    const colonIdx = inner.indexOf(":");
    if (colonIdx > 0 && colonIdx < 100) {
      const headline = inner.slice(0, colonIdx).trim();
      const paragraph = inner.slice(colonIdx + 1).trim();
      if (paragraph) {
        result.push({ headline: headline.replace(/:$/, ""), paragraph });
        continue;
      }
    }

    // Final fallback: treat entire block as paragraph with empty headline
    if (inner) {
      result.push({ headline: "", paragraph: inner });
    }
  }

  return result;
};
