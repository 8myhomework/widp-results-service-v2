# JSDoc Standard

## When JSDoc is required

Add or update JSDoc for:

* Exported functions, classes, interfaces, types, and business-rule constants.
* Public Angular service and component methods whose contracts are not obvious.
* Parsers, normalizers, validators, migration functions, checksum functions, scoring functions, and authorization functions.
* Internal functions with side effects or important domain assumptions.

Simple private callbacks, self-explanatory assignments, test cases, and framework lifecycle hooks do not need ceremonial comments unless they contain non-obvious behavior.

## What to document

Explain the contract and the reason behind important behavior. Include:

* A concise purpose statement.
* Domain invariants and distinctions that must be preserved.
* `@param` for each meaningful parameter.
* `@returns` when a value is returned.
* `@throws` for intentional validation or operational errors.
* Side effects, file writes, external calls, mutation, caching, or security requirements.
* Deprecation and migration guidance when applicable.

Do not restate syntax, promise behavior the implementation does not provide, or preserve outdated comments after code changes.

JSDoc and unit tests serve different purposes and are both required for executable changes: JSDoc explains the caller-facing contract, while unit tests prove that the implementation honors it.

## Examples

```ts
/**
 * Parses a canonical Area Profile key into validated domain values.
 *
 * Multi-character suffixes are handled as complete codes so `ISP` and `PIS`
 * retain their different ordered meanings.
 *
 * @param key - Uppercase canonical Area Profile key.
 * @returns The validated dimensions represented by the key.
 * @throws {WidpDomainValidationError} When any dimension is unsupported.
 */
```

```js
/**
 * Verifies the generated asset baseline without modifying source assets.
 *
 * @param {string} filePath Baseline file to inspect.
 * @param {string} expectedContent Deterministically regenerated content.
 * @throws {Error} When the baseline is missing or stale.
 */
```

## Review checklist

* Does the JSDoc match the current function signature and behavior?
* Does it explain meaningful WIDP, security, or mutation constraints?
* Are errors and side effects visible to callers?
* Could a future contributor use the symbol correctly without reading its implementation?
* Are tests present for the documented contract?
