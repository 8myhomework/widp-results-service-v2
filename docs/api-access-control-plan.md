# API Access Control and Partner Authorization Plan

## Purpose

This plan replaces the current shared `TEMP_CHECK` secret with identity-based, revocable access control for WIDP API consumers. It covers first-party applications and server-to-server integrations in which an approved third party submits assessment scores and receives WIDP results.

Assessment answers and reports are sensitive personal data. Authentication alone is therefore insufficient. Every request must also be authorized for a known organization, permitted operations, report class, and current business standing.

## Current State

Legacy `/api` routes currently use one value from the `TEMP_CHECK` environment
variable. The middleware performs an exact comparison against the raw
`Authorization` header and fails closed when the value is absent from the
environment. `POST /api/v2/results` temporarily bypasses that middleware for a
regression-testing deployment. This exception is explicitly non-production and
must be removed before implementing or validating the production flow below.

This temporary control has important limitations:

* Every consumer shares one credential and identity.
* A single consumer cannot be revoked without rotating every consumer.
* The credential does not expire and has no scopes.
* Requests cannot be reliably attributed to an organization or integration.
* Business standing, report-class entitlement, and tenant isolation are not enforced.
* Credential issuance, rotation, and use are not durably audited.

## Recommended Architecture

Use OAuth 2.0 client credentials for machine-to-machine access, with one confidential client per third-party integration and per environment.

Affiliate staff using a browser require a separate human flow: Cognito
authorization code with PKCE, followed by server-side mapping of the verified
token subject to an affiliate membership and purchasing account. Never place an
M2M client secret in the browser. Both human and machine flows produce a verified
internal billing owner; neither accepts an affiliate ID from the result request.

```text
Third-party server
    |
    | client credentials grant
    v
Amazon Cognito token endpoint
    |
    | short-lived scoped access token
    v
Amazon API Gateway + AWS WAF
    |
    | signature, issuer, audience, expiry, and route-scope checks
    v
WIDP authorization middleware
    |
    | partner status, entitlement, tenant, and policy checks
    v
WIDP scoring and result assembly
    |
    +--> MongoDB partner/access records
    +--> immutable security audit events
```

### AWS responsibilities

* **Amazon Cognito User Pools:** issue OAuth 2.0 access tokens through the client-credentials grant. Create a dedicated app client for each partner integration and environment.
* **Amazon API Gateway:** provide the public API boundary, require valid JWT access tokens, enforce route scopes, request-size limits, and baseline throttling.
* **AWS WAF:** block known malicious traffic and optionally apply IP reputation and rate-based rules.
* **AWS Secrets Manager:** store WIDP-owned secrets and rotation material. A partner must store its issued client secret in its own secret manager; secrets must never be committed, logged, or sent through ordinary email.
* **AWS KMS:** protect Secrets Manager values, logs, and other sensitive AWS resources. It can also back MongoDB client-side field-level encryption if selected.
* **Amazon CloudWatch:** operational metrics, alarms, and security-relevant logs.
* **AWS CloudTrail:** audit administrative changes to Cognito, API Gateway, WAF, KMS, and Secrets Manager.

### MongoDB responsibilities

MongoDB remains the authoritative application store for partner status, tenant ownership, entitlements, credential metadata, and application-level audit events. Do not store Cognito client secrets or raw access tokens in MongoDB.

## Identity and Token Rules

### Partner identity

Each external integration receives a unique identity. Credentials must not be shared between partners, between production and non-production, or between unrelated applications owned by the same partner.

The Cognito app-client identifier is mapped to an internal `partnerId` and `integrationId`. Internal identifiers, not partner-supplied request fields, determine the tenant and permissions for a request.

### Token type and flow

Third-party backends use the OAuth 2.0 client-credentials grant and receive an **access token**. They must send it as:

```http
Authorization: Bearer <access-token>
```

Do not accept ID tokens, raw client secrets, API keys, tokens in query strings, or browser-stored partner credentials as authorization.

The client-credentials exchange must occur only from a confidential server-side workload. A browser, mobile application, or distributed desktop application cannot safely hold a client secret and requires a separate user-oriented authorization design.

### Token lifetime

Start with a 15-minute access-token lifetime and adjust only after measuring operational impact. Partners should cache a token securely and reuse it until approximately 75 percent of its lifetime has elapsed rather than request a token for every API call.

Short lifetimes limit the useful life of a stolen bearer token. Because a signed JWT remains cryptographically valid until it expires, Cognito client disablement alone does not satisfy immediate business-status revocation. The application entitlement check described below is mandatory.

### Token validation

At the API boundary validate all of the following:

* Signature using the issuer's published keys and an explicitly allowed algorithm.
* Exact issuer.
* Expected audience or resource binding supported by the selected API Gateway/Cognito configuration.
* Expiration and not-before times with a small documented clock-skew allowance.
* Token use is `access`, never `id`.
* Required scope for the route.
* Known Cognito client identifier.

Reject invalid or expired credentials with `401 Unauthorized`. Reject a valid identity that lacks permission or is not in good standing with `403 Forbidden`. Responses must not expose which internal check failed.

## Authorization Model

Authentication establishes which integration is calling. Authorization independently decides what it may do now.

### Initial scopes

Use small, operation-oriented scopes:

| Scope | Permitted operation |
| --- | --- |
| `widp/questions:read` | Retrieve approved questionnaire definitions and selection options. |
| `widp/results:generate` | Submit assessment data for scoring and receive an entitled result. |
| `widp/results:read` | Retrieve a previously stored result when that endpoint exists. |

Do not create broad scopes such as `admin` for partner integrations. Future operations receive separate scopes.

### Application entitlements

Scopes are the coarse authorization layer. MongoDB entitlements provide the business and tenant layer. Before performing a protected operation, require all of the following:

1. The partner and integration exist.
2. Both have status `ACTIVE`.
3. `validFrom` has passed and `validUntil`, if present, has not passed.
4. The partner is in good standing and no administrative suspension is active.
5. The requested operation is in the integration's allowed operations.
6. Requested language, age group, and report class are entitled.
7. The request is bound to the authenticated partner's tenant.
8. Any contractual quota or assessment-credit rule succeeds atomically.

For report generation, Class C must be an explicit entitlement. Possession of `widp/results:generate` does not imply access to Class C professional content.

### Assessment inventory entitlement

Successful result generation also requires one available purchased assessment
credit owned by the authenticated affiliate or partner. The affiliate identity
must be derived from verified token claims and the internal client-ID mapping;
an affiliate, partner, tenant, lot, or balance identifier in the request body
must never select the billed account.

Credits are purchased in lots so the system preserves commercial provenance:

* Quantity originally purchased
* Quantity remaining
* Purchase/order reference
* Effective and optional expiration dates
* Product and permitted Report Classes
* Administrative status
* Every debit, reversal, and adjustment

The API must atomically reserve exactly one eligible credit for a new successful
assessment. If no eligible credit remains, return `402` with a stable generic
`ASSESSMENT_CREDITS_EXHAUSTED` code and do not return or persist a new result.
Any preliminary deterministic validation or calculation is discarded. This
response is available only after authentication, so it does not reveal affiliate
standing to an anonymous caller.

### Partner states

Use explicit states rather than a boolean:

* `PENDING`: onboarding is incomplete; no production access.
* `ACTIVE`: requests may be authorized subject to entitlements.
* `SUSPENDED`: temporarily denied, normally reversible.
* `REVOKED`: permanently denied; new credentials require a new approval decision.
* `EXPIRED`: the contractual access period ended.

Default to deny for an absent, unknown, or unrecognized state.

## Revocation and Credential Rotation

### Immediate access revocation

Revoking a partner requires one administrative operation to:

1. Atomically change the partner or integration status in MongoDB and record who performed the action, when, and why.
2. Disable or delete the corresponding Cognito app client so no new access tokens can be minted.
3. Invalidate any authorization cache entry for that integration.
4. Emit a security audit event and operational metric.

Every result-generating request must consult current entitlement state. A short cache may be introduced for availability and latency only if its maximum revocation delay is accepted as a written business rule. For the initial implementation, perform the authoritative status lookup on every result request. If caching is later added, target no more than 30 seconds and provide active invalidation.

### Individual access-token denial

Client-credentials JWTs normally need no server-side session record. If an individual token must be denied before expiry, keep a TTL-backed denylist keyed by a one-way hash of its `jti`, expiring at the token's `exp`. This is an incident-response feature, not a substitute for short token lifetimes and integration-status checks.

### Rotation

Cognito app clients have a single active client secret, so zero-downtime partner rotation should use overlapping integration credentials:

1. Provision a replacement app client linked to the same partner and entitlements.
2. Deliver the new credentials through an approved secure channel.
3. Allow a short, recorded overlap window.
4. Confirm successful use of the replacement.
5. Disable the old app client and close the rotation record.

Rotate on suspected exposure, staff or vendor changes, contractual change, and a defined periodic schedule. Never reveal an existing secret through an administrative API.

## Proposed MongoDB Model

```ts
type PartnerStatus =
  | "PENDING"
  | "ACTIVE"
  | "SUSPENDED"
  | "REVOKED"
  | "EXPIRED";

type Partner = {
  _id: ObjectId;
  name: string;
  status: PartnerStatus;
  validFrom: Date;
  validUntil?: Date;
  standingReviewedAt?: Date;
  standingReviewedBy?: string;
  suspensionReasonCode?: string;
  createdAt: Date;
  updatedAt: Date;
};

type PartnerIntegration = {
  _id: ObjectId;
  partnerId: ObjectId;
  environment: "sandbox" | "production";
  name: string;
  cognitoClientId: string;
  status: PartnerStatus;
  allowedOperations: Array<
    "questions:read" | "results:generate" | "results:read"
  >;
  allowedReportClasses: Array<"A" | "C">;
  allowedLanguages: Array<"English" | "Spanish" | "Portuguese">;
  allowedAgeGroups: Array<"Adult" | "Youth">;
  validFrom: Date;
  validUntil?: Date;
  lastCredentialRotationAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

type AssessmentCreditLot = {
  _id: ObjectId;
  partnerId: ObjectId;
  productCode: "WIDP_ASSESSMENT";
  purchaseReference: string;
  purchasedQuantity: number;
  remainingQuantity: number;
  allowedReportClasses: Array<"A" | "C">;
  status: "PENDING" | "ACTIVE" | "SUSPENDED" | "EXHAUSTED" | "EXPIRED";
  validFrom: Date;
  validUntil?: Date;
  createdAt: Date;
  updatedAt: Date;
};

type AssessmentCreditEntry = {
  _id: ObjectId;
  partnerId: ObjectId;
  integrationId: ObjectId;
  lotId: ObjectId;
  assessmentId: ObjectId;
  idempotencyKey: string;
  requestFingerprint: string;
  entryType: "DEBIT" | "REVERSAL" | "ADJUSTMENT";
  quantity: 1 | -1;
  occurredAt: Date;
  reasonCode: string;
  correlationId: string;
};

type ResultGenerationRequest = {
  _id: ObjectId;
  partnerId: ObjectId;
  integrationId: ObjectId;
  idempotencyKey: string;
  requestFingerprint: string;
  status: "IN_PROGRESS" | "SUCCEEDED" | "FAILED";
  assessmentId?: ObjectId;
  resultId?: ObjectId;
  responseStatus?: number;
  createdAt: Date;
  completedAt?: Date;
};

type SecurityAuditEvent = {
  _id: ObjectId;
  occurredAt: Date;
  requestId?: string;
  actorType: "PARTNER_INTEGRATION" | "WIDP_USER" | "SYSTEM";
  actorId: string;
  partnerId?: ObjectId;
  integrationId?: ObjectId;
  action: string;
  resourceType?: string;
  resourceId?: string;
  outcome: "ALLOWED" | "DENIED" | "SUCCEEDED" | "FAILED";
  reasonCode?: string;
  sourceIp?: string;
  userAgent?: string;
  correlationId: string;
  metadata?: Record<string, string | number | boolean>;
};
```

Required indexes include:

* Unique `PartnerIntegration.cognitoClientId`.
* Unique `(integrationId, idempotencyKey)` on result-generation requests and
  credit entries.
* Credit-lot eligibility indexes beginning with `partnerId`, `status`,
  `productCode`, Report Class, validity, and deterministic consumption order.
* Partner/status and validity indexes.
* Audit indexes on `occurredAt`, `partnerId`, `integrationId`, `action`, and
  `correlationId`.

Audit retention must be a documented policy; a TTL index may enforce it only
after legal, privacy, and contractual requirements are established.

Do not place client secrets, bearer tokens, full assessment answers, or full result narratives in audit events. Hash or truncate identifiers that are not required for investigation.

## Atomic Assessment-Credit Consumption

MongoDB guarantees atomicity for a single-document update, and its conditional
update filters can prevent a lot from going below zero. Because this workflow
also creates an idempotency record, debit ledger entry, assessment, and result,
use a MongoDB transaction rather than treating separate writes as one operation.
Transactions require an Atlas cluster or replica-set deployment that supports
them and should remain short.

### Required transaction flow

1. Require an `Idempotency-Key` and compute a keyed request fingerprint without
   logging or storing raw answers in the idempotency record.
2. Start a transaction using majority durability appropriate to the production
   cluster.
3. Load the integration and partner by verified identity and recheck both are
   `ACTIVE`, in good standing, within their validity windows, and entitled to
   the requested operation and dimensions.
4. Look up `(integrationId, idempotencyKey)`:
   * If a successful record with the same fingerprint exists, return its stored
     result without another debit.
   * If the key exists with a different fingerprint, reject with `409`.
   * If it is still in progress, return a deterministic retry response.
5. Select the first eligible lot using a documented deterministic rule:
   earliest expiration first, then oldest purchase, then `_id`.
6. Conditionally decrement that exact lot with a filter containing
   `remainingQuantity: { $gt: 0 }`, active status, owner, product, Report Class,
   and validity bounds. Never use an upsert for consumption.
7. If no lot matches, abort and return `402 ASSESSMENT_CREDITS_EXHAUSTED`.
8. Insert the immutable debit entry and persist the assessment and reproducible
   result/version metadata in the same transaction.
9. Mark the idempotency record `SUCCEEDED`, commit, and only then return the
   result.
10. Retry only transaction errors classified by the MongoDB driver as safe to
    retry. A retry must reuse the same idempotency key and fingerprint.

This ordering ensures concurrent requests cannot spend the same final credit,
and a network retry cannot charge twice. Compute and validate the deterministic
score/content selection before opening the transaction where practical, but
recheck authorization and consume the credit inside the transaction. Do not
return a newly generated result unless the debit and persisted result commit.

### Reversals and adjustments

Never edit or delete a historical debit to restore inventory. Create a
compensating `REVERSAL` entry and increment the originating lot in a controlled
administrative transaction. Require an authorized actor, reason code,
correlation ID, and reference to the original debit. Purchasing another block
creates a new lot rather than modifying the original purchased quantity.

### Balance calculation

`remainingQuantity` is the concurrency-control value used for fast eligibility
checks. The immutable credit-entry ledger is the audit source used to reconcile
the balance. A scheduled reconciliation must verify:

```text
purchased quantity + adjustments + reversals - debits = remaining quantity
```

Any mismatch raises an operational alert and blocks unsafe automatic repair.

## API Request Rules

For every request:

1. API Gateway assigns or propagates a correlation identifier.
2. Authentication and route-scope checks run before the Express application.
3. Middleware derives `partnerId` and `integrationId` from verified token claims and the internal mapping.
4. Middleware loads current entitlement state and attaches a read-only authorization context to the request.
5. Controllers use that context; they never trust tenant, scope, or class authorization supplied in the request body.
6. A structured audit event records the decision and outcome without sensitive payload content.

Apply schema validation, a strict JSON content type, conservative payload-size limits, and request timeouts. Reject unknown fields once the v2 contract is stable. Require result-generation requests to use an `Idempotency-Key` scoped to the integration and store the request fingerprint and prior outcome. Retain idempotency and credit-ledger records long enough to satisfy billing disputes, audit, and replay protection; do not apply a short TTL until those requirements are approved. Reuse of the key with a different payload must fail.

## Tenant and Data Isolation

Every persisted assessment, result, idempotency record, or callback configuration must contain the internal `partnerId`. All reads and writes must include that value in the database predicate. Never fetch by a resource ID and then check tenant ownership afterward.

Use unguessable resource identifiers. A partner must not be able to select another tenant by changing a request field. Administrative cross-tenant access must use a separate human identity, explicit role, and audit path—not partner M2M credentials.

## Network and Platform Protection

* Require TLS; redirect or reject plaintext traffic.
* Put the public API behind API Gateway and WAF rather than exposing Elastic Beanstalk directly.
* Restrict the application load balancer or environment so only the gateway-approved path can reach it where the selected AWS topology supports this.
* Set API-level and route-level throttles. If API Gateway usage plans and API keys are used for per-partner metering, treat the key only as a meter identifier in addition to OAuth—not as authorization.
* Consider optional partner IP allowlists only as defense in depth; they do not replace credentials and can create operational fragility.
* Use least-privilege IAM roles and separate AWS accounts or strong environment boundaries for production and non-production.
* Keep MongoDB private through Atlas PrivateLink or an equivalent private network path where available; restrict database users to required collections and operations.
* Encrypt data in transit and at rest. Evaluate MongoDB Queryable Encryption or client-side field-level encryption for directly identifying or especially sensitive fields, with AWS KMS-backed keys.

## Observability and Incident Response

Track at minimum:

* Token issuance failures and unusual issuance volume.
* `401` and `403` rates by integration and route.
* Requests from suspended or unknown integrations.
* Per-partner request rate, latency, and result-generation failures.
* Credential creation, rotation, suspension, and revocation.
* Repeated idempotency conflicts and payload-validation failures.

Create CloudWatch alarms for anomalous denial rates, traffic spikes, WAF blocks, entitlement-store failures, and audit-write failures. Security logs must use correlation IDs and structured reason codes. They must never contain secrets, tokens, assessment answers, or result content.

Define a runbook for compromised credentials: suspend integration, disable Cognito app client, invalidate cache, deny known token identifiers if necessary, review audit events, issue replacement credentials, and document restoration approval.

## Availability and Failure Policy

Authorization fails closed. If the token cannot be validated, the partner record cannot be loaded, its state is ambiguous, or the audit control required for the operation is unavailable, do not generate or return a result.

Health endpoints intended for infrastructure may be unauthenticated only if they reveal no application, dependency, configuration, or customer detail. Public documentation endpoints should be explicitly classified instead of accidentally bypassing the `/api` middleware.

## Implementation Phases

### Phase 1: Foundations and decisions

1. Inventory every current and intended API consumer, including the first-party frontend.
2. Classify each as a human-interactive client, confidential M2M client, or internal AWS workload.
3. Define production and sandbox environments, data ownership, audit retention, contractual quotas, and the accepted maximum revocation delay.
4. Define the initial scope-to-route and entitlement matrix.
5. Choose the API Gateway integration topology for the existing Elastic Beanstalk service.

### Phase 2: Infrastructure as code

1. Create a Cognito resource server and custom scopes.
2. Create one sandbox app client for a test partner using client credentials only.
3. Configure API Gateway JWT authorization, route scopes, request limits, access logs, and throttles.
4. Add WAF protections and CloudWatch alarms.
5. Manage all infrastructure through the project's selected infrastructure-as-code tool; do not rely on undocumented console configuration.

### Phase 3: Application authorization

1. Add MongoDB connectivity and repositories for partners, integrations, audit events, and idempotency records.
2. Add verified-identity context middleware and the fail-closed entitlement policy.
3. Add assessment-credit lot, immutable ledger, and idempotency repositories.
4. Enforce Class A/Class C, language, age-group, operation, tenant, and positive
   assessment inventory in one fail-closed orchestration path.
5. Atomically debit one eligible credit and persist the assessment/result using
   the transaction flow in this plan.
6. Add structured authorization and inventory errors plus correlation IDs.
7. Add redacted security and credit-ledger audit events and metrics.
8. Preserve `TEMP_CHECK` only on explicitly identified legacy routes during migration; never allow a request to fall back from failed OAuth to the shared secret.

### Phase 4: Administrative lifecycle

1. Implement a restricted administrative workflow to approve, suspend, revoke, expire, and restore partners.
2. Provision, rotate, and disable Cognito app clients through a controlled backend operation.
3. Require a reason and actor identity for every status or entitlement change.
4. Add dual approval for production credential issuance or restoration if business risk warrants it.
5. Provide a read-only audit view for authorized WIDP administrators.

### Phase 5: Migration

1. Pilot the flow with one sandbox integration.
2. Run legacy and OAuth-protected API versions in parallel for a time-boxed migration window.
3. Give each existing consumer unique credentials and least-privilege entitlements.
4. Monitor denials, latency, and correctness before production cutover.
5. Disable and remove `TEMP_CHECK`, rotate any environment where it was used, and verify no client still sends it.
6. Prevent direct access that bypasses API Gateway.

### Phase 6: Hardening

1. Perform cross-tenant, scope-escalation, suspended-partner, replay, rotation, and revocation-delay tests.
2. Run dependency, static, dynamic, and infrastructure security checks in CI.
3. Conduct a threat-model review and external penetration test before broad third-party onboarding.
4. Exercise the credential-compromise and partner-suspension runbooks.
5. Review scopes, entitlements, inactive integrations, and audit retention on a recurring schedule.

## Required Tests

* Missing, malformed, expired, wrong-issuer, wrong-audience, wrong-token-use, and invalid-signature tokens return `401`.
* Valid tokens without the required route scope return `403`.
* Unknown, pending, suspended, revoked, and expired partners return `403`.
* An `ACTIVE` partner cannot request a disallowed report class, language, age group, or operation.
* Class C content is never returned without its explicit entitlement.
* Requests cannot select or read another partner's data.
* Disabling an integration prevents new token issuance and application status revocation blocks existing unexpired tokens within the documented maximum delay.
* Credential rotation supports the approved overlap period and old credentials stop working afterward.
* Idempotent replay returns the prior result; reuse of a key with a changed payload fails.
* Rate limits protect the service without causing cross-partner interference.
* Logs and audit events contain no client secret, bearer token, answers, or result narrative.
* MongoDB or authorization dependency failures deny access rather than bypass policy.
* Two concurrent requests competing for the final credit produce exactly one
  successful debit and one exhausted response.
* Replaying the same idempotency key and fingerprint returns the original result
  without decrementing a second credit.
* Reusing an idempotency key with different answers or dimensions returns `409`
  and does not alter inventory.
* Expired, suspended, future-dated, wrong-product, and wrong-Class lots are not
  consumed.
* Multiple lots consume deterministically by earliest expiration, then purchase
  order, without allowing any balance below zero.
* A failed transaction, result persistence failure, or authorization change
  creates neither a debit nor a returned new result.
* Reversals create compensating ledger entries and restore only the originating
  lot through an authorized transaction.
* Ledger reconciliation detects any disagreement with lot balances.

## Definition of Done

* Every API request is attributable to a unique human or machine identity.
* Each third-party integration has its own production and sandbox credentials.
* Tokens are short-lived, scoped access tokens issued by a trusted OAuth server.
* Current partner standing and entitlements are checked before results are generated or returned.
* Every newly generated result consumes exactly one eligible purchased credit,
  and exhausted partners are rejected without a result.
* Credit consumption, result persistence, and idempotency completion commit
  atomically and are reconcilable through an immutable ledger.
* A partner can be suspended or revoked without rotating other partners' credentials.
* Class C and tenant access are explicitly enforced.
* Administrative changes and API authorization outcomes are auditable.
* Secrets and tokens are absent from source control, MongoDB, application logs, and audit payloads.
* API Gateway, WAF, monitoring, alarms, and runbooks are deployed through versioned infrastructure as code.
* The shared `TEMP_CHECK` mechanism and any direct API bypass are removed after migration.

## References

* [Amazon Cognito: Scopes, M2M, and resource servers](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-define-resource-servers.html)
* [Amazon Cognito: App clients and client-credentials grants](https://docs.aws.amazon.com/cognito/latest/developerguide/user-pool-settings-client-apps.html)
* [Amazon Cognito: Custom-scope multi-tenancy](https://docs.aws.amazon.com/cognito/latest/developerguide/scope-based-multi-tenancy.html)
* [Amazon Cognito: Token revocation behavior](https://docs.aws.amazon.com/cognito/latest/developerguide/token-revocation.html)
* [Amazon API Gateway: Request throttling](https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-request-throttling.html)
* [Amazon API Gateway: HTTP API JWT authorizers](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html)
* [MongoDB: Field-level encryption and AWS KMS](https://www.mongodb.com/docs/mongodb-shell/field-level-encryption/)
* [MongoDB: Transactions](https://www.mongodb.com/docs/manual/core/transactions/)
* [MongoDB: `findOneAndUpdate`](https://www.mongodb.com/docs/manual/reference/method/db.collection.findoneandupdate/)
