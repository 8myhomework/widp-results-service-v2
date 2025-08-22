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
  const paragraphBlocks = html.match(/<p>(.*?)<\/p>/gis);

  if (!paragraphBlocks) return [];

  for (const block of paragraphBlocks) {
    // Clean <p> tags and newline escapes
    const inner = block
      .replace(/^<p>/i, "")
      .replace(/<\/p>$/i, "")
      .replace(/\\n/g, "")
      .trim();

    // Split into headline and paragraph
    const [headlineRaw, ...paragraphParts] = inner.split(/<br\s*\/?>/i);
    const headline = headlineRaw.trim().replace(/:$/, "");
    const paragraph = paragraphParts.join(" ").trim();

    if (headline && paragraph) {
      result.push({ headline, paragraph });
    }
  }

  return result;
};
