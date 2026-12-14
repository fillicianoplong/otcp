# Security review checklist (W-62)

| ID | Finding | Severity | Status | Fix / note |
| --- | --- | --- | --- | --- |
| S-01 | Share tokens must not be stored in plaintext | High | Fixed | `create_share_link` returns the token once; `share_links` stores SHA-256 hash only (`20261214170000_share_rpc_and_open_share_items.sql`). |
| S-02 | Anonymous clients must not read owner tables directly | High | Fixed | RLS on owner tables; `open_share` is security definer and returns a read-only payload. |
| S-03 | Revoke must stop token reuse immediately | Medium | Fixed | `revoke_share_link` sets `revoked_at`; `open_share` ignores revoked rows. Unit coverage in `tests/unit/openShareClient.test.ts`. |
| S-04 | Client bundle must not ship service keys | High | Fixed | Existing `scripts/check-client-bundle-secrets.mjs` in `npm test`. |
| S-05 | External links from notices/about | Low | Fixed | `rel="noopener noreferrer"` on YGOPRODeck and package links. |
| S-06 | Referrer leakage on outbound links | Low | Fixed | `Referrer-Policy: strict-origin-when-cross-origin` meta on the HTML shell. |

Review date: 2026-12-14. Deferred: full CSP header (requires GitHub Pages response headers); tracked in architecture risk R-07.