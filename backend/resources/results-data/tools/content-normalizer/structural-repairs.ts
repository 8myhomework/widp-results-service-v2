import {
  ProfileContentBlock,
  assertProfileContentBlocks,
} from "./content-block-contract";

function isHeadingOnly(block: ProfileContentBlock): boolean {
  return (
    block.headline !== "" &&
    block.paragraph === "" &&
    block.attributes.length === 0
  );
}

function isListOnly(block: ProfileContentBlock): boolean {
  return (
    block.headline === "" &&
    block.paragraph === "" &&
    block.attributes.length > 0
  );
}

/**
 * Applies conservative structural repairs to parsed content blocks.
 *
 * A heading-only block followed immediately by a list-only block represents a
 * single legacy section. Combining those blocks replaces the Portuguese
 * request-time summary repair and also handles equivalent Class C
 * characteristic sections without language-specific matching.
 *
 * @param blocks - Strict parsed blocks in source order.
 * @returns New strict blocks with adjacent section fragments combined.
 */
export function applyStructuralRepairs(
  blocks: readonly ProfileContentBlock[]
): ProfileContentBlock[] {
  assertProfileContentBlocks(blocks);
  const repaired: ProfileContentBlock[] = [];

  for (let index = 0; index < blocks.length; index += 1) {
    const current = blocks[index];
    const next = blocks[index + 1];

    if (current && next && isHeadingOnly(current) && isListOnly(next)) {
      repaired.push({
        headline: current.headline,
        paragraph: "",
        attributes: [...next.attributes],
      });
      index += 1;
      continue;
    }

    if (current) {
      repaired.push({
        headline: current.headline,
        paragraph: current.paragraph,
        attributes: [...current.attributes],
      });
    }
  }

  assertProfileContentBlocks(repaired);
  return repaired;
}
