# Montage Studio Agent — MACS Media Engineering

One private ChatGPT plugin and one existing action service. This repository is
the source mirror for owner control; do not create a second Site or MCP backend.
The production target must be explicitly selected. Browser-local projects stay
local. No media, account credentials or client content belong in the package.

## Bootstrap and environment

- Default: isolated staging with `MONTAGE_STUDIO_TOKEN`.
- Explicit production: `MONTAGE_STUDIO_ENVIRONMENT=production` and a distinct
  dedicated `MONTAGE_PRODUCTION_TOKEN` in the private hosted secret store.
- Verify owner identity with `MONTAGE_OWNER_EMAIL`. Invalid configuration,
  wrong owner, missing token, and unknown targets fail closed.
- Obtain a separate expiring scoped service token through the authenticated
  Studio token issuance contract. Prefer project:read, timeline:read initially.
  Grant project:write/timeline:write only for approved editing. Do not use an
  account password, raw session, signing key or existing token from another
  environment. Production token issuance must be owner-controlled. A secure
  issuance/control interface and live project discovery are still blockers.
- The private adapter intentionally disables spend, token-management, publishing,
  external-source mutations, arbitrary backend action IDs and unapproved edits.
  Edits need explicit human approval plus a stable idempotency key. Paid lanes,
  if separately released, require independent budget and approval enforcement.

## Agent use

ChatGPT: existing Montage Studio Agent plugin. Begin with connection status,
capabilities, and describe the action. For Hermes, Antigravity, Codex, Claude
and other MCP clients, reuse the standard MCP or existing CLI and local pipeline
contract described in [the multi-agent workflow](../../docs/MACS-MULTI-AGENT-WORKFLOW.md).
The sovereign MCP route is source-available; its public production availability
must be verified separately. Never share one owner's token among agents.

## Evidence and rollout

Before production connect: independent code/security review of the exact diff,
owner-only Sites audience, secure token issuance, project list and describe
readback, denial of unapproved actions by non-mutating test, rollback preserved.
The previous private Site version stays available for rollback; remove and revoke
only the newly issued scoped token. No backend deployment or data migration in
this adapter change. Run `node --test worker/index.test.mjs`, build and validate.
