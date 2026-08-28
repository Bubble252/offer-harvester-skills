# Offer Harvester Skills

[简体中文](README.zh-CN.md)

Standalone-ready Skill packages for the [Offer Harvester](https://github.com/Bubble252/offer-harvester) graduate-application workflow.

This repository is a dedicated incubation home for Product Skills. The packages are ready to be versioned, tested, reviewed, and later extracted into separate repositories, but they still depend on the Offer Harvester control plane for workspace access, evidence audit, privacy routing, and candidate writes.

## Skills

| Skill | Use it for | Package candidate | Status |
| --- | --- | --- | --- |
| `contact-email-coach` | Draft and audit advisor contact email candidates | `offer-harvester-skill-contact-email-coach` | standalone-ready, incubating |
| `advisor-due-diligence` | Review advisor identity, evidence coverage, gaps, and risk signals | `offer-harvester-skill-advisor-due-diligence` | standalone-ready, incubating |
| `recommendation-letter-helper` | Prepare recommender requests and reference-only evidence packets | `offer-harvester-skill-recommendation-letter-helper` | standalone-ready, incubating |

Every Skill is `candidate-only` and `no-send`. No Skill may send email, contact an advisor, submit an application, impersonate a recommender, overwrite confirmed profile data, change tracker state, or promote memory.

## Repository Shape

```text
skills/
  contact-email-coach/
  advisor-due-diligence/
  recommendation-letter-helper/
tools/
  check_product_skill_standalone_ready.py
  plan_product_skill_export.py
docs/
  standalone-readiness.md
  host-integration.md
packages/
  sdk-js/
    src/
    tests/
apps/
  web/
  browser-extension/
```

Each Skill package contains:

- `SKILL.md`
- `agents/openai.yaml`
- `references/contract.md`
- `skill.manifest.json`
- `schemas/input.schema.json`
- `schemas/output.schema.json`
- at least three fully synthetic fixtures
- public minimal examples

## Validate

```bash
make verify
```

This runs the standalone readiness checker, prints the manifest-bound export plan, builds the
Web App, packages the browser extension, compiles the Python tools, and checks staged text
whitespace.

## TypeScript-Facing SDK

The repository includes a zero-dependency Node 18+ SDK skeleton at
[`packages/sdk-js/`](packages/sdk-js/). It is the shared contract layer for future DSH hosts,
browser extensions, and standalone Skill web apps.

```bash
npm --prefix packages/sdk-js test
```

It provides catalog and manifest loading, lightweight JSON Schema validation, request payload
builders, a local mock adapter, an Offer Harvester HTTP adapter, and a browser-safe host client.
The HTTP adapter only calls
the candidate endpoint and rejects a host response unless it preserves `no_send=true` and
`requires_user_confirmation=true`.

```js
import {
  OfferHarvesterHttpAdapter,
  SkillRepository,
  buildRequestPayload,
} from "@offer-harvester/skills";

const repository = new SkillRepository({ root: "." });
const adapter = new OfferHarvesterHttpAdapter(repository, {
  baseUrl: "http://127.0.0.1:8000",
});
const result = await adapter.run({
  skillId: "contact-email-coach",
  payload: buildRequestPayload("contact-email-coach", { target_id: "target_demo" }),
});
```

The SDK is prepared for public beta distribution as `@offer-harvester/skills@beta`. It uses ESM
JavaScript with `.d.ts` declarations; the Vite application is the first real browser consumer.
Stable `1.0.0` publication remains manual until host compatibility has stayed stable across two
releases. See [npm SDK Release](docs/npm-release.md).

## Product Surfaces

- [Skill Web App](docs/web-app.md): React workbench with local demo candidates and optional
  scoped-host execution.
- [Browser Companion](docs/browser-extension.md): Chrome/Edge MV3 capture of selected public page
  text into unverified evidence candidates.

Both surfaces reuse the Offer Harvester logo and browser-safe SDK. Neither can bypass the host
control plane, send mail, automatically collect pages, or turn candidates into trusted writes.

## Local CLI

Install the runner in editable mode:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install --no-use-pep517 -e .
```

Use `--no-use-pep517` when running with older or offline pip environments. The package has no runtime dependencies.

Commands:

```bash
offer-harvester-skill list
offer-harvester-skill validate-fixtures
offer-harvester-skill build-payload --skill contact-email-coach \
  --input skills/contact-email-coach/fixtures/happy-path.json
offer-harvester-skill run --skill contact-email-coach \
  --adapter mock \
  --case contact-happy-path \
  --input skills/contact-email-coach/fixtures/happy-path.json
```

The HTTP adapter keeps the same candidate endpoint shape as Offer Harvester:

```bash
offer-harvester-skill run --skill advisor-due-diligence \
  --adapter http \
  --base-url http://127.0.0.1:8000 \
  --token "$OFFER_HARVESTER_PLUGIN_TOKEN" \
  --input advisor-input.json
```

HTTP mode only calls `/api/plugin/skills/{skill_id}/run` and still requires the host to return `no_send=true` and `requires_user_confirmation=true`.

## Host Integration

These Skills are designed to be called by a host such as Offer Harvester Skill Lab or a DeepSeek Harness adapter. See [Host Integration](docs/host-integration.md).

The repository now includes a local Web App and unpacked Chrome/Edge extension. The JavaScript SDK
is prepared for an npm public beta; it is not a PyPI package, store-listed extension, or an
OAuth/email client.
