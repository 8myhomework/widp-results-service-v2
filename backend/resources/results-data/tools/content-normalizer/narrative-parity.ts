import { ProfileContentBlock } from "./content-block-contract";
import { decodeLegacyEntities } from "./legacy-content-parser";

const STRUCTURAL_TAG = /<\s*\/?\s*(?:p|div|br)\b[^>]*>/gi;
const TOKEN_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

/**
 * Extracts ordered lexical content while ignoring structural formatting.
 *
 * @param value - Plain narrative text.
 * @returns Unicode word and number tokens in source order.
 */
export function narrativeTokens(value: string): string[] {
  return value.match(TOKEN_PATTERN) ?? [];
}

/**
 * Extracts narrative tokens from trusted legacy source markup.
 *
 * @param source - Original catalog text.
 * @returns Ordered narrative tokens with structural tags omitted.
 */
export function sourceNarrativeTokens(source: string): string[] {
  const text = decodeLegacyEntities(source.replace(STRUCTURAL_TAG, " "));
  return narrativeTokens(text);
}

/**
 * Extracts narrative tokens from strict blocks in their rendered order.
 *
 * @param blocks - Normalized content blocks.
 * @returns Ordered headline, paragraph, and attribute tokens.
 */
export function blockNarrativeTokens(
  blocks: readonly ProfileContentBlock[]
): string[] {
  return blocks.flatMap((block) => [
    ...narrativeTokens(block.headline),
    ...narrativeTokens(block.paragraph),
    ...block.attributes.flatMap(narrativeTokens),
  ]);
}

/**
 * Proves that normalization retained every lexical narrative token in order.
 *
 * Formatting-only punctuation and whitespace are intentionally excluded because
 * headings, lists, and dotted leaders become typed structure.
 *
 * @param source - Trusted legacy catalog text.
 * @param blocks - Candidate normalized blocks.
 * @throws {Error} At the first missing, added, reordered, or rewritten token.
 */
export function assertNarrativeParity(
  source: string,
  blocks: readonly ProfileContentBlock[]
): void {
  const sourceTokens = sourceNarrativeTokens(source);
  const blockTokens = blockNarrativeTokens(blocks);
  const length = Math.max(sourceTokens.length, blockTokens.length);

  for (let index = 0; index < length; index += 1) {
    if (sourceTokens[index] !== blockTokens[index]) {
      throw new Error(
        `Narrative parity failed at token ${index}: source=${JSON.stringify(
          sourceTokens[index]
        )}, normalized=${JSON.stringify(blockTokens[index])}.`
      );
    }
  }
}
