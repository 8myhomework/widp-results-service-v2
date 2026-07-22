import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  AssetMigrationRecord,
  classifyCollisions,
  createMigrationRecords,
  deriveProfileCandidate,
  extractTemperamentCode,
  normalizeSourceContent,
} from "./asset-migration-manifest";

test("derives a canonical profile using controlled directory values", () => {
  const records = createMigrationRecords(
    "ClassA/English/Adult/Female/Social/EAFASISP.txt",
    Buffer.from("approved content", "utf8")
  );

  assert.equal(records.length, 1);
  assert.equal(records[0].canonicalKey, "EAFASISP");
  assert.equal(
    records[0].canonicalPath,
    "ClassA/English/Adult/Female/Social/EAFASISP.txt"
  );
  assert.equal(records[0].status, "ready");
});

test("expands a gender-neutral source into explicit Male and Female candidates", () => {
  const records = createMigrationRecords(
    "ClassC/Spanish/Youth/Relationship/SYRSP.txt",
    Buffer.from("shared content", "utf8")
  );

  assert.deepEqual(
    records.map((record) => record.canonicalKey).sort(),
    ["SYFCRSP", "SYMCRSP"]
  );
  assert.ok(records.every((record) => record.notes.some((note) => note.includes("gender-neutral"))));
});

test("preserves ISP and PIS as distinct complete suffixes and rejects IPS", () => {
  assert.equal(extractTemperamentCode("EAFASISP"), "ISP");
  assert.equal(extractTemperamentCode("EAFASPIS"), "PIS");
  assert.equal(extractTemperamentCode("EAFASIPS"), null);
});

test("separates a Social Area prefix from SC and SP classifications", () => {
  assert.equal(extractTemperamentCode("EAFASC", ["EAFAS"]), "C");
  assert.equal(extractTemperamentCode("EAFASSC", ["EAFAS"]), "SC");
  assert.equal(extractTemperamentCode("EAFASP", ["EAFAS"]), "P");
  assert.equal(extractTemperamentCode("EAFASSP", ["EAFAS"]), "SP");
});

test("classifies supporting content and invalid paths without concealing them", () => {
  assert.equal(
    deriveProfileCandidate("ClassC/English/Adult/Adult English Overview.txt").kind,
    "supporting"
  );
  assert.equal(deriveProfileCandidate("index.php").kind, "invalid");
});

test("distinguishes same-content duplicates from conflicting duplicates", () => {
  const base: AssetMigrationRecord = {
    originalPath: "first.txt",
    canonicalPath: "ClassA/English/Adult/Female/Social/EAFASC.txt",
    canonicalKey: "EAFASC",
    detectedEncoding: "utf-8",
    sourceChecksum: "source-a",
    normalizedContentChecksum: "same",
    status: "ready",
    notes: [],
  };
  const duplicate = classifyCollisions([
    base,
    { ...base, originalPath: "second.txt", sourceChecksum: "source-b" },
  ]);
  assert.ok(duplicate.every((record) => record.status === "duplicate"));

  const conflict = classifyCollisions([
    base,
    {
      ...base,
      originalPath: "second.txt",
      normalizedContentChecksum: "different",
    },
  ]);
  assert.ok(conflict.every((record) => record.status === "conflict"));
});

test("detects case-only target collisions", () => {
  const records = classifyCollisions([
    {
      originalPath: "first.txt",
      canonicalPath: "ClassA/English/Adult/Female/Social/EAFASC.txt",
      canonicalKey: "EAFASC",
      detectedEncoding: "utf-8",
      sourceChecksum: "a",
      normalizedContentChecksum: "a",
      status: "ready",
      notes: [],
    },
    {
      originalPath: "second.txt",
      canonicalPath: "classa/english/adult/female/social/EAFASC.txt",
      canonicalKey: "DIFFERENT",
      detectedEncoding: "utf-8",
      sourceChecksum: "b",
      normalizedContentChecksum: "b",
      status: "ready",
      notes: [],
    },
  ]);

  assert.ok(records.every((record) => record.status === "conflict"));
  assert.ok(
    records.every((record) =>
      record.notes.some((note) => note.includes("case-insensitive"))
    )
  );
});

test("normalizes line endings without rewriting narrative text", () => {
  assert.equal(
    normalizeSourceContent(Buffer.from("first\r\nsecond\rthird", "utf8"), "utf-8"),
    "first\nsecond\nthird"
  );
  assert.throws(
    () => normalizeSourceContent(Buffer.from("text"), "unsupported"),
    /Unsupported detected encoding/
  );
});
