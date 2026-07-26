import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { ResultContentRepository } from "./result-content-repository";

const REPOSITORY_ROOT = path.resolve(process.cwd());
const CATALOG_ROOT = path.join(
  REPOSITORY_ROOT,
  "generated",
  "content",
  "2.0.0"
);
const INDEX_PATH = path.join(CATALOG_ROOT, "catalog-index.json");

function repository(): ResultContentRepository {
  return ResultContentRepository.fromDirectory(CATALOG_ROOT);
}

test("returns strict content for an exact canonical key", () => {
  const record = repository().getExact("EAFASC");

  assert.ok(record);
  assert.equal(record.key, "EAFASC");
  assert.equal(record.kind, "area-profile");
  assert.ok(record.blocks.length > 0);
});

test("returns null silently for missing or case-mismatched keys", () => {
  const content = repository();

  assert.equal(content.getExact("eafasc"), null);
  assert.equal(content.getExact("EAFAS"), null);
  assert.equal(content.getExact("../EAFASC"), null);
  assert.equal(content.getExact("UNKNOWN"), null);
});

test("preserves an approved empty record without borrowing content", () => {
  const record = repository().getExact("EYFCLSP");

  assert.ok(record);
  assert.deepEqual(record.blocks, []);
  assert.equal(repository().getExact("EYFCLSP")?.source.path, record.source.path);
});

test("returns defensive copies of cached records", () => {
  const content = repository();
  const first = content.getExact("EAFASC");
  assert.ok(first);
  first.blocks.length = 0;

  const second = content.getExact("EAFASC");
  assert.ok(second);
  assert.ok(second.blocks.length > 0);
});

test("fails closed for duplicate keys and checksum drift", () => {
  const index = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
  const duplicated = {
    ...index,
    records: [...index.records.slice(0, -1), index.records[0]],
  };
  assert.throws(
    () => new ResultContentRepository(duplicated, () => ""),
    /Duplicate structured catalog key/
  );

  const content = new ResultContentRepository(index, () => "changed");
  assert.throws(() => content.getExact("EAFASC"), /checksum changed/);
});

test("fails closed for an unapproved catalog index", () => {
  const index = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
  assert.throws(
    () =>
      new ResultContentRepository(
        { ...index, catalogChecksum: "0".repeat(64) },
        () => ""
      ),
    /not the approved version/
  );
});
