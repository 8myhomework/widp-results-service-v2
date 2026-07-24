import {
  ProfileContentBlock,
  assertProfileContentBlocks,
} from "./content-block-contract";

const STRUCTURAL_TAG = /^<\s*(\/?)\s*(p|div|br)\b[^>]*>$/i;
const ANY_TAG = /<[^>]+>/g;
const NUMBERED_ITEM = /^\s*\d+[.)]\s+/;
const DOT_LEADER = /\.{5,}/;

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: "\"",
};

/**
 * Decodes the conservative entity set supported by the legacy catalog.
 *
 * Unknown named entities are retained verbatim so content is never guessed.
 *
 * @param value - Legacy text that may contain HTML character references.
 * @returns Text with safe named and valid numeric references decoded.
 */
export function decodeLegacyEntities(value: string): string {
  return value.replace(
    /&(#\d+|#x[0-9a-f]+|[a-z]+);/gi,
    (entity, code: string) => {
      if (code[0] === "#") {
        const hexadecimal = code[1]?.toLowerCase() === "x";
        const digits = code.slice(hexadecimal ? 2 : 1);
        const value = Number.parseInt(digits, hexadecimal ? 16 : 10);
        return Number.isFinite(value) && value >= 0 && value <= 0x10ffff
          ? String.fromCodePoint(value)
          : entity;
      }
      return NAMED_ENTITIES[code.toLowerCase()] ?? entity;
    }
  );
}

function normalizeText(value: string): string {
  return decodeLegacyEntities(value)
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]*\n[ \t]*/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function isLikelyHeadline(value: string): boolean {
  if (!value) return false;
  if (value.endsWith(":") && value.length <= 180) return true;
  const letters = value.match(/\p{L}/gu) ?? [];
  return (
    value.length <= 180 &&
    letters.length > 0 &&
    letters.every((letter) => letter === letter.toLocaleUpperCase())
  );
}

function cleanHeadline(value: string): string {
  return value.replace(/:\s*$/, "").trim();
}

function dottedAttribute(value: string): string {
  return value
    .replace(/\s*\.{5,}\s*/, ": ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function segmentsToBlocks(rawSegments: string[]): ProfileContentBlock[] {
  const segments = rawSegments.map(normalizeText).filter(Boolean);
  if (segments.length === 0) return [];

  const dotted = segments.filter((segment) => DOT_LEADER.test(segment));
  if (dotted.length > 0 && dotted.length === segments.length) {
    return [
      {
        headline: "",
        paragraph: "",
        attributes: dotted.map(dottedAttribute),
      },
    ];
  }

  if (segments.every((segment) => NUMBERED_ITEM.test(segment))) {
    return [{ headline: "", paragraph: "", attributes: segments }];
  }

  const [first, ...rest] = segments;
  if (rest.length > 0 && isLikelyHeadline(first)) {
    if (rest.every((segment) => NUMBERED_ITEM.test(segment))) {
      return [
        {
          headline: cleanHeadline(first),
          paragraph: "",
          attributes: rest,
        },
      ];
    }
    return [
      {
        headline: cleanHeadline(first),
        paragraph: rest.join(" "),
        attributes: [],
      },
    ];
  }

  if (segments.length === 1 && isLikelyHeadline(first)) {
    return [{ headline: cleanHeadline(first), paragraph: "", attributes: [] }];
  }

  if (segments.length === 1) {
    const colon = first.indexOf(":");
    if (colon > 0 && colon < 100) {
      return [
        {
          headline: cleanHeadline(first.slice(0, colon + 1)),
          paragraph: first.slice(colon + 1).trim(),
          attributes: [],
        },
      ];
    }
  }

  return [{ headline: "", paragraph: segments.join(" "), attributes: [] }];
}

/**
 * Parses trusted legacy catalog markup without executing or rendering HTML.
 *
 * Only the structural tags observed in the frozen catalog are accepted. Broken
 * opening/closing tag balance is tolerated because paragraph and division
 * boundaries are treated as independent separators.
 *
 * @param source - UTF-8 catalog text containing plain text or legacy markup.
 * @returns Strict plain-text blocks suitable for catalog compilation.
 * @throws {Error} When unsupported markup or invalid normalized output appears.
 */
export function parseLegacyContent(source: string): ProfileContentBlock[] {
  if (typeof source !== "string") {
    throw new Error("Legacy content must be a string.");
  }
  if (source.includes("\uFFFD")) {
    throw new Error("Legacy content contains a Unicode replacement character.");
  }

  const blocks: ProfileContentBlock[] = [];
  let segments: string[] = [];
  let text = "";
  let cursor = 0;

  const flushText = () => {
    segments.push(text);
    text = "";
  };
  const flushBlock = () => {
    flushText();
    blocks.push(...segmentsToBlocks(segments));
    segments = [];
  };

  for (const match of source.matchAll(ANY_TAG)) {
    text += source.slice(cursor, match.index);
    cursor = (match.index ?? 0) + match[0].length;
    const tag = match[0].match(STRUCTURAL_TAG);
    if (!tag) {
      throw new Error(`Unsupported legacy markup: ${match[0]}`);
    }
    const closing = tag[1] === "/";
    const name = tag[2].toLowerCase();
    if (name === "br") {
      flushText();
    } else if (name === "p" || name === "div") {
      if (closing || text.trim() || segments.some((item) => item.trim())) {
        flushBlock();
      }
    }
  }
  text += source.slice(cursor);
  flushBlock();

  const nonEmpty = blocks.filter(
    (block) =>
      block.headline !== "" ||
      block.paragraph !== "" ||
      block.attributes.length > 0
  );
  assertProfileContentBlocks(nonEmpty);
  return nonEmpty;
}
