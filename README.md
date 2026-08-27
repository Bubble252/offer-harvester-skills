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

This runs the standalone readiness checker, prints the manifest-bound export plan, compiles the Python tools, and checks staged text whitespace.

## Host Integration

These Skills are designed to be called by a host such as Offer Harvester Skill Lab or a DeepSeek Harness adapter. See [Host Integration](docs/host-integration.md).

They are not yet standalone applications, npm/PyPI packages, browser extensions, or OAuth/email clients.
