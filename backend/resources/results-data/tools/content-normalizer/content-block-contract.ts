export type ProfileContentBlock = {
  headline: string;
  paragraph: string;
  attributes: string[];
};

const BLOCK_PROPERTIES = ["attributes", "headline", "paragraph"];
const HTML_TAG_PATTERN = /<\/?[a-z][^>]*>/i;

function assertPlainText(value: unknown, field: string): asserts value is string {
  if (typeof value !== "string") {
    throw new Error(`${field} must be a string.`);
  }
  if (value.includes("\uFFFD")) {
    throw new Error(`${field} contains a Unicode replacement character.`);
  }
  if (HTML_TAG_PATTERN.test(value)) {
    throw new Error(`${field} contains HTML markup.`);
  }
}

/**
 * Validates the strict normalized content-block contract.
 *
 * This validation belongs at the build boundary so malformed content cannot
 * enter either the future JSON response or the trusted server-side HTML
 * renderer.
 *
 * @param value - Candidate normalized content blocks.
 * @throws {Error} When a block has missing, extra, incorrectly typed, or unsafe
 * fields.
 */
export function assertProfileContentBlocks(
  value: unknown
): asserts value is ProfileContentBlock[] {
  if (!Array.isArray(value)) {
    throw new Error("Normalized content must be an array of blocks.");
  }

  value.forEach((candidate, blockIndex) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      throw new Error(`Block ${blockIndex} must be an object.`);
    }
    const block = candidate as Record<string, unknown>;
    const properties = Object.keys(block).sort();
    if (JSON.stringify(properties) !== JSON.stringify(BLOCK_PROPERTIES)) {
      throw new Error(
        `Block ${blockIndex} must contain only headline, paragraph, and attributes.`
      );
    }

    assertPlainText(block["headline"], `Block ${blockIndex} headline`);
    assertPlainText(block["paragraph"], `Block ${blockIndex} paragraph`);
    if (!Array.isArray(block["attributes"])) {
      throw new Error(`Block ${blockIndex} attributes must be an array.`);
    }
    block["attributes"].forEach((attribute, attributeIndex) =>
      assertPlainText(
        attribute,
        `Block ${blockIndex} attribute ${attributeIndex}`
      )
    );
  });
}
