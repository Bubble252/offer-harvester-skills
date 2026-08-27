# Host Integration

[简体中文](host-integration.zh-CN.md)

Offer Harvester Skills are host-neutral at the package level, but Product Skills need a host to execute them safely.

## Host Responsibilities

A host must provide:

- target, profile, advisor, and evidence context;
- confirmation status for private profile fields;
- material review and EvidenceAudit;
- candidate-only persistence;
- visible risk tags and blocked reasons;
- a user review step before any real-world action.

## Adapter Contract

A host adapter should:

1. read `skills/catalog.json`;
2. load the selected `skill.manifest.json`;
3. validate input against `schemas/input.schema.json`;
4. execute the host-controlled workflow;
5. validate output against `schemas/output.schema.json`;
6. persist only candidate execution records;
7. show the user the evidence and no-send boundary.

The Python runner provides two first adapters:

- `LocalMockAdapter`: validates input and returns a synthetic fixture output.
- `OfferHarvesterHTTPAdapter`: calls `/api/plugin/skills/{skill_id}/run` on an Offer Harvester host and rejects responses that do not preserve `no_send=true` and `requires_user_confirmation=true`.

## JavaScript SDK

`packages/sdk-js/` provides the same low-risk host boundary for Node 18+ hosts and browser
clients:

- `SkillRepository` loads the catalog, manifest, schemas, and synthetic fixtures.
- `buildRequestPayload` normalizes the three current Product Skill payloads.
- `LocalMockAdapter` validates a fixture-backed candidate flow.
- `OfferHarvesterHttpAdapter` calls only `/api/plugin/skills/{skill_id}/run`.
- `OfferHarvesterBrowserClient` runs a candidate Skill or saves selected public webpage text only
  through the host's browser-evidence candidate endpoint.

The package is an unpublished TypeScript-facing SDK: zero runtime dependencies, ESM JavaScript,
and `.d.ts` declarations. It is not allowed to select a workspace, retain private profile
documents, or turn a candidate into a trusted write.

## Forbidden Host Shortcuts

Do not let a host adapter send email, submit applications, impersonate recommenders, overwrite confirmed facts, or promote memory from a Skill result without the normal Offer Harvester review gates.
