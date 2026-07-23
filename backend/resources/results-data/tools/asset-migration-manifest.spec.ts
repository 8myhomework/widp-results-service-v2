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

test("maps shared supporting content to explicit genders and correct metadata", () => {
  const records = createMigrationRecords(
    "ClassC/Spanish/Adult/Adult Spanish Releationship.txt",
    Buffer.from("approved introduction", "utf8")
  );

  assert.equal(records.length, 2);
  assert.ok(records.every((record) => record.contentKind === "area-introduction"));
  assert.ok(records.every((record) => record.sourceGender === "Shared"));
  assert.ok(records.every((record) => record.disposition === "fallback"));
  assert.ok(
    records.every((record) =>
      record.canonicalPath?.endsWith("Relationship Introduction.txt")
    )
  );
});

test("keeps approved non-content files while excluding them from the catalog", () => {
  for (const originalPath of [".gitkeep", "index.php"]) {
    const [record] = createMigrationRecords(
      originalPath,
      Buffer.from("not catalog content", "utf8")
    );
    assert.equal(record.disposition, "excluded");
    assert.equal(record.selectedForCatalog, false);
  }
});

test("distinguishes same-content duplicates from conflicting duplicates", () => {
  const base: AssetMigrationRecord = {
    originalPath: "first.txt",
    canonicalPath: "ClassA/English/Adult/Female/Social/EAFASC.txt",
    canonicalKey: "EAFASC",
    contentKind: "area-profile",
    sourceGender: "Shared",
    targetGender: "Female",
    detectedEncoding: "utf-8",
    sourceChecksum: "source-a",
    normalizedContentChecksum: "same",
    status: "ready",
    disposition: "fallback",
    selectedForCatalog: true,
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
      contentKind: "area-profile",
      sourceGender: "Female",
      targetGender: "Female",
      detectedEncoding: "utf-8",
      sourceChecksum: "a",
      normalizedContentChecksum: "a",
      status: "ready",
      disposition: "selected",
      selectedForCatalog: true,
      notes: [],
    },
    {
      originalPath: "second.txt",
      canonicalPath: "classa/english/adult/female/social/EAFASC.txt",
      canonicalKey: "DIFFERENT",
      contentKind: "area-profile",
      sourceGender: "Female",
      targetGender: "Female",
      detectedEncoding: "utf-8",
      sourceChecksum: "b",
      normalizedContentChecksum: "b",
      status: "ready",
      disposition: "selected",
      selectedForCatalog: true,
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

test("selects a gender-specific source and retains a shared source as provenance", () => {
  const shared = createMigrationRecords(
    "ClassC/English/Adult/Relationship/EARMC.txt",
    Buffer.from("shared wording", "utf8")
  ).find((record) => record.targetGender === "Male");
  const specific = createMigrationRecords(
    "ClassC/English/Adult/Male/Relationship/EARMC.txt",
    Buffer.from("gender-specific wording", "utf8")
  )[0];
  assert.ok(shared);

  const records = classifyCollisions([shared, specific]);
  const selected = records.find((record) => record.sourceGender === "Male");
  const redundant = records.find((record) => record.sourceGender === "Shared");
  assert.equal(selected?.disposition, "selected");
  assert.equal(selected?.selectedForCatalog, true);
  assert.equal(redundant?.disposition, "redundant");
  assert.equal(redundant?.selectedForCatalog, false);
  assert.ok(records.every((record) => record.status === "conflict"));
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
