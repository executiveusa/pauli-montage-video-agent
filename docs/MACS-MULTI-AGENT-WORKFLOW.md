# MACS Media Engineering — one studio, all authorized agents

Status: proposed routing contract; local and hosted readiness must be checked
on each task. This extends the existing OpenMontage pipeline and action registry,
not a new orchestrator, API or generator. Project context and assets remain
within the explicitly authorized repo/workspace and owner scope.

## Agent cold start

1. Identify the repo, commit and project. Read local AGENTS.md, CONTEXT.md,
   the pinned Vibe method and OpenMontage AGENT_GUIDE.md. Do not scan or copy
   all personal or client repos. Acquire the requested assets and rights only.
2. Select an existing manifest in pipeline_defs/. Read its stage director skills
   and provider skill references. For footage use documentary-montage,
   clip-factory, podcast-repurpose or talking-head as appropriate; for UI use
   screen-demo; for drawn/animated work use animation, animated-explainer or
   character-animation; for cinematic work use cinematic or hybrid.
3. Discovery: local tool registry first; for hosted work authenticate separately
   per agent, discover live capabilities, describe the exact action, and use
   only that workspace. Do not invent provider availability.
4. Create a shot list/EDL with asset IDs, timings, dimensions, rights, audio
   plan, quality lane, cost ceiling, and review checkpoints. Source untouched.
5. Route local tools (FFmpeg, Remotion, HyperFrames, local assets and verified
   animation adapters) first. Model-specific tools need their director skills.
   For cloud work quote cost and get explicit approval. Missing readiness is a
   blocker, never a reason to submit twice. No automatic publishing or spending.
6. Verify exported media decode, dimensions, timing, audio, captions, approved
   rights, and checksums; attach exact export/manifest and job/version receipt.
   Follow Vibe proof, independent review and release.

## Google Flow — optional human-authorized export helper, not a confirmed API

Google's official Flow help currently describes 50 daily credits for eligible
no-subscription users, but region, quotas, supported models and actual account
balance vary. Costs and watermark/usage limits can change. Sources:
- https://support.google.com/flow/answer/16353333
- https://support.google.com/flow/answer/16526234
- https://antigravity.google/docs/browser/

The agent must treat Flow as an external, user-authorized browser/export lane
unless an official supported API is verified. Use Antigravity's documented
browser only when the Google account and site are approved, and follow service
terms, permission prompts and rate limits. Never scrape credentials/cookies,
automate around quota or CAPTCHA, rotate accounts, or buy credits. Do not assume
Antigravity quota and Flow credits are interchangeable. No unofficial private
API or replay of undocumented requests.

Prepare a shot manifest locally: project/shot ID, prompt, original reference
asset permission, composition, aspect, duration, continuity and zero-dollar
ceiling. Owner reviews the prompt and authorizes the use of their Flow allowance.
Check the signed-in account and current model/credit cost before any generation.
If no entitled credit balance is confirmed, stop or use the existing local
pipeline. Do not switch to a paid model or purchase credits. Export through
Flow's UI; verify license, watermark constraints, origin, output duration/size
and checksum. Import only the authorized export into the same Montage project
through its proven asset path. No Flow account login or generation was executed
for this documentation change.

## Cross-agent transport and handoff

ChatGPT private plugin uses five existing tools with approved owner binding.
Local Hermes, Codex, Antigravity and Claude can read this contract plus
AGENT_GUIDE.md and pipeline manifests. Hosted agents need independent, scoped,
revocable credentials and a verified endpoint; never embed tokens in prompts or
repo files. Use the existing universal action contract, not a parallel queue:
capability discovery -> describe -> idempotency-bound action -> saved readback.
Pass only task ID, repo/ref, authorized project ID, pipeline, stage, artifacts,
budget, approval state, receipts and blockers to the next authorized agent.
Do not send secrets or client media to a different workspace.
