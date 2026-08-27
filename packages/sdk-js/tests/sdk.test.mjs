import assert from "node:assert/strict";
import { test } from "node:test";
import {
  HostAdapterError,
  LocalMockAdapter,
  OfferHarvesterHttpAdapter,
  SchemaValidationError,
  SkillRepository,
  buildRequestPayload,
  collectSchemaErrors,
  ensureCandidateBoundary,
  validateAgainstSchema,
} from "../src/index.mjs";
import { OfferHarvesterBrowserClient } from "../src/browser.mjs";

const ROOT = new URL("../../..", import.meta.url).pathname;

test("loads product skills from the manifest-bound catalog", async () => {
  const repository = new SkillRepository({ root: ROOT });
  const skills = await repository.productSkills();

  assert.deepEqual(
    skills.map((skill) => skill.skill_id).sort(),
    ["advisor-due-diligence", "contact-email-coach", "recommendation-letter-helper"],
  );
  assert.equal(skills.every((skill) => skill.no_send === true), true);
});

test("validates payloads against skill input schema", async () => {
  const repository = new SkillRepository({ root: ROOT });
  const schema = await repository.schema("contact-email-coach", "input");

  validateAgainstSchema({ target_id: "target_demo", mode: "new" }, schema);
  assert.throws(
    () => validateAgainstSchema({ mode: "new" }, schema),
    SchemaValidationError,
  );
  assert.deepEqual(collectSchemaErrors({ target_id: "x", extra: true }, schema), [
    "$ has unexpected fields: extra",
  ]);
});

test("builds host request payloads from raw fixture shape", () => {
  const payload = buildRequestPayload("recommendation-letter-helper", {
    input: {
      target_id: "target_demo",
      recommender_name: "Prof. Example",
      relationship: "course instructor",
    },
  });

  assert.deepEqual(payload, {
    target_id: "target_demo",
    mode: "request_and_packet",
    recommender_name: "Prof. Example",
    relationship: "course instructor",
    notes: "",
  });
});

test("local mock adapter preserves candidate-only boundary", async () => {
  const repository = new SkillRepository({ root: ROOT });
  const adapter = new LocalMockAdapter(repository);

  const result = await adapter.run({
    skillId: "contact-email-coach",
    caseId: "contact-happy-path",
    payload: { target_id: "target_demo", mode: "new" },
  });

  assert.equal(result.adapter, "local-mock-js");
  assert.equal(result.result.no_send, true);
  assert.equal(result.result.requires_user_confirmation, true);
});

test("host adapter calls Offer Harvester candidate endpoint", async () => {
  const repository = new SkillRepository({ root: ROOT });
  const calls = [];
  const adapter = new OfferHarvesterHttpAdapter(repository, {
    baseUrl: "http://127.0.0.1:8000/",
    token: "token-for-test",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            skill_id: "advisor-due-diligence",
            candidate_status: "candidate",
            requires_user_confirmation: true,
            no_send: true,
            risk_tags: [],
            output: {},
          };
        },
      };
    },
  });

  const result = await adapter.run({
    skillId: "advisor-due-diligence",
    payload: { advisor_id: "advisor_demo", target_id: "", mode: "", notes: "" },
  });

  assert.equal(calls[0].url, "http://127.0.0.1:8000/api/plugin/skills/advisor-due-diligence/run");
  assert.equal(calls[0].options.headers["X-Offer-Harvester-Plugin-Token"], "token-for-test");
  assert.equal(result.result.no_send, true);
});

test("rejects host responses that try to bypass confirmation", () => {
  assert.throws(
    () => ensureCandidateBoundary({
      candidate_status: "candidate",
      no_send: true,
      requires_user_confirmation: false,
    }),
    HostAdapterError,
  );
});

test("browser client keeps webpage captures candidate-only", async () => {
  const calls = [];
  const client = new OfferHarvesterBrowserClient({
    baseUrl: "http://127.0.0.1:8000",
    token: "token-for-test",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            candidate_id: "browser_evidence_demo",
            status: "candidate",
            no_send: true,
            requires_user_confirmation: true,
          };
        },
      };
    },
  });

  const result = await client.captureBrowserEvidence({
    source_url: "https://example.edu/advisor",
    page_title: "Advisor page",
    selected_text: "Research interests: trustworthy AI.",
  });

  assert.equal(result.candidate_id, "browser_evidence_demo");
  assert.equal(calls[0].url, "http://127.0.0.1:8000/api/plugin/browser/evidence-candidates");
  assert.equal(calls[0].options.headers["X-Offer-Harvester-Plugin-Scopes"], "advisor:report");
});
