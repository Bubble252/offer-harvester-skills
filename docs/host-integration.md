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

## Forbidden Host Shortcuts

Do not let a host adapter send email, submit applications, impersonate recommenders, overwrite confirmed facts, or promote memory from a Skill result without the normal Offer Harvester review gates.
