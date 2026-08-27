# Standalone Readiness

[简体中文](standalone-readiness.zh-CN.md)

This repository makes three Product Skills ready for future independent release while keeping their current runtime boundary honest.

## What Ready Means

A Skill is standalone-ready when it has:

- a concise `SKILL.md`;
- UI metadata in `agents/openai.yaml`;
- a human-readable contract in `references/contract.md`;
- a `skill.manifest.json`;
- JSON input and output schemas;
- at least three fully synthetic fixtures covering `candidate`, `needs_review`, and `blocked`;
- examples for public documentation;
- a checker that proves these files exist and preserve no-send boundaries.

## What It Does Not Mean

Standalone-ready does not mean the Skill can bypass a host. The current packages still require
the Offer Harvester control plane for private data, evidence audit, trusted writes, and user
confirmation. A local Web App and browser extension may execute or capture candidates, but do
not own trusted state.

## Validation

```bash
make verify
```

The checker rejects missing manifests, missing schemas, insufficient fixture coverage, real-looking emails, URLs, API keys, unsafe writes, and accidental `README.md` files inside individual Skill folders.

## Runner Milestone

The repository now includes a Python package and CLI skeleton:

- `pyproject.toml` and `setup.py` for editable local installation.
- `src/offer_harvester_skills/` for catalog loading, schema validation, fixture validation, mock execution, and Offer Harvester HTTP host calls.
- `offer-harvester-skill` console command.
- `tests/` for runner and adapter compatibility checks.

This is a runner foundation, not a public PyPI release. Keep package publication manual until the host adapter contract and schema compatibility stay stable across at least two releases.

## SDK Milestone

The repository also includes `packages/sdk-js/`, a zero-dependency Node 18+,
TypeScript-facing SDK with a browser-safe client. `apps/web/` is a Vite React workbench and
`apps/browser-extension/` is an unpacked Chrome/Edge MV3 extension. Public npm release and store
publication remain manual until host compatibility is proven across at least two compatible
releases.
