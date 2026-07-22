# Security Governance

## Baseline

Security is part of every task, not a separate hardening phase. Design, implementation, review, and testing must consider the current [OWASP Top 10](https://owasp.org/www-project-top-ten/), [OWASP API Security Top 10](https://owasp.org/API-Security/), and applicable controls from the [OWASP Application Security Verification Standard](https://owasp.org/www-project-application-security-verification-standard/).

Use the latest stable guidance when beginning material security work and record a version when citing individual ASVS requirements.

## Required practices

* Validate input at every trust boundary using allowlists, types, length limits, ranges, and strict schemas.
* Encode output for its destination. Sanitize approved rich content with a maintained, allowlist-based library; do not create ad hoc regular-expression sanitizers.
* Use parameterized database operations and safe platform APIs. Never concatenate untrusted input into queries, paths, shell commands, HTML, or redirects.
* Authenticate every protected operation and authorize the specific object, tenant, action, and report class. Default to deny and fail closed.
* Derive tenant identity from verified credentials, not request-body fields. Include tenant ownership in database predicates.
* Apply least privilege to AWS IAM, MongoDB users, tokens, scopes, network access, and administrative roles.
* Keep secrets in an approved secret manager. Never commit, expose to frontend bundles, print, or return secrets and tokens.
* Encrypt sensitive data in transit and at rest. Collect and retain only what the product needs.
* Use secure defaults for CORS, headers, cookies, methods, payload sizes, timeouts, rate limits, and error messages.
* Return generic client errors while logging safe correlation and reason codes. Never log credentials, tokens, assessment answers, personal data, or result narratives.
* Pin and review dependencies, examine audit findings, and avoid adding a package when maintained platform functionality is sufficient.

## API review

For every endpoint, verify:

1. Who may call it and which token type and scope it accepts.
2. Which tenant and resources the caller may access.
3. Which fields may be supplied and returned.
4. Whether repeated or concurrent requests can cause replay, double spending, or inconsistent state.
5. Appropriate rate, payload, and resource-consumption limits.
6. Safe handling of upstream services, redirects, URLs, files, and callbacks.
7. Auditing requirements without sensitive payload capture.

API keys may identify usage for quotas but must not replace authentication. Class C content requires explicit authorization.

## Frontend security

* Do not rely on frontend validation or route guards as authorization.
* Avoid direct DOM HTML insertion. If approved legacy HTML must render, sanitize it and document the trust boundary.
* Do not store sensitive tokens in insecure browser storage or expose server credentials in Angular environment files.
* Prevent sensitive data from entering URLs, analytics, browser logs, error telemetry, and autocomplete unintentionally.
* Use safe link behavior and validate navigation targets.

## Security verification

Unit tests are required for security-relevant behavior. Add negative tests for invalid input, missing authorization, cross-tenant access, excessive payloads, and unexpected states. Run dependency and static checks appropriate to the change. High-risk work requires a brief threat model describing assets, actors, entry points, trust boundaries, abuse cases, and mitigations.

If a potential vulnerability is discovered, avoid publishing exploit details or secrets in ordinary logs and documentation. Preserve evidence safely, report the risk clearly, and do not broaden the requested scope with destructive remediation.
