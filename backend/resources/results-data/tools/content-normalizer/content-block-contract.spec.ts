import * as assert from "node:assert/strict";
import { test } from "node:test";
import { assertProfileContentBlocks } from "./content-block-contract";

test("accepts strict plain-text blocks", () => {
  const blocks = [
    {
      headline: "SOCIAL PROFILE",
      paragraph: "A normalized paragraph.",
      attributes: ["First characteristic.", "Second characteristic."],
    },
    { headline: "", paragraph: "Introduction.", attributes: [] },
  ];

  assert.doesNotThrow(() => assertProfileContentBlocks(blocks));
});

test("rejects the legacy array-valued paragraph shape", () => {
  assert.throws(
    () =>
      assertProfileContentBlocks([
        { headline: "", paragraph: ["Invalid"], attributes: [] },
      ]),
    /paragraph must be a string/
  );
});

test("rejects missing or additional block properties", () => {
  assert.throws(
    () => assertProfileContentBlocks([{ headline: "", paragraph: "" }]),
    /must contain only/
  );
  assert.throws(
    () =>
      assertProfileContentBlocks([
        { headline: "", paragraph: "", attributes: [], html: "<p>unsafe</p>" },
      ]),
    /must contain only/
  );
});

test("rejects HTML and replacement characters in normalized output", () => {
  assert.throws(
    () =>
      assertProfileContentBlocks([
        { headline: "<strong>Heading</strong>", paragraph: "", attributes: [] },
      ]),
    /contains HTML/
  );
  assert.throws(
    () =>
      assertProfileContentBlocks([
        { headline: "", paragraph: "Damaged \uFFFD content", attributes: [] },
      ]),
    /replacement character/
  );
});
