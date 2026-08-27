import {
  HostAdapterError,
  buildRequestPayload,
  createTimeoutSignal,
  ensureCandidateBoundary,
  validateAgainstSchema,
} from "./core.mjs";

export {
  HostAdapterError,
  SkillSdkError,
  SchemaValidationError,
  buildRequestPayload,
  collectSchemaErrors,
  ensureCandidateBoundary,
  validateAgainstSchema,
} from "./core.mjs";

export async function loadJsonFile(relativePath, options = {}) {
  const { readFile } = await import("node:fs/promises");
  const { resolve } = await import("node:path");
  const root = options.root || ".";
  const fullPath = resolve(String(root), relativePath);
  return JSON.parse(await readFile(fullPath, "utf8"));
}

export class SkillRepository {
  constructor(options = {}) {
    this.root = options.root || ".";
    this.catalogObject = options.catalog || null;
    this.manifestObjects = options.manifests || {};
    this.schemaObjects = options.schemas || {};
  }

  async catalog() {
    if (!this.catalogObject) {
      this.catalogObject = await loadJsonFile("skills/catalog.json", { root: this.root });
    }
    return this.catalogObject;
  }

  async productSkills() {
    const catalog = await this.catalog();
    return (catalog.skills || []).filter((item) => item.category === "product");
  }

  async getSkill(skillId) {
    const skills = await this.productSkills();
    const skill = skills.find((item) => item.skill_id === skillId);
    if (!skill) {
      throw new SkillSdkError(`unknown product skill: ${skillId}`);
    }
    return skill;
  }

  async manifest(skillId) {
    if (!this.manifestObjects[skillId]) {
      const skill = await this.getSkill(skillId);
      this.manifestObjects[skillId] = await loadJsonFile(skill.manifest, { root: this.root });
    }
    return this.manifestObjects[skillId];
  }

  async schema(skillId, schemaKind) {
    const cacheKey = `${skillId}:${schemaKind}`;
    if (!this.schemaObjects[cacheKey]) {
      const skill = await this.getSkill(skillId);
      const manifest = await this.manifest(skillId);
      const schemaPath = manifest.paths?.[`${schemaKind}_schema`];
      if (!schemaPath) {
        throw new SkillSdkError(`unknown schema kind: ${schemaKind}`);
      }
      this.schemaObjects[cacheKey] = await loadJsonFile(`${skill.path}/${schemaPath}`, {
        root: this.root,
      });
    }
    return this.schemaObjects[cacheKey];
  }

  async fixturePaths(skillId) {
    const { readdir } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const skill = await this.getSkill(skillId);
    const manifest = await this.manifest(skillId);
    const fixtureDir = join(String(this.root), skill.path, manifest.paths.fixtures);
    const names = await readdir(fixtureDir);
    return names.filter((name) => name.endsWith(".json")).sort().map((name) => `${skill.path}/${manifest.paths.fixtures}/${name}`);
  }

  async loadFixture(skillId, caseId) {
    const paths = await this.fixturePaths(skillId);
    for (const fixturePath of paths) {
      const fixture = await loadJsonFile(fixturePath, { root: this.root });
      const stem = fixturePath.split("/").pop().replace(/\.json$/, "");
      if (fixture.case_id === caseId || stem === caseId) {
        return fixture;
      }
    }
    throw new SkillSdkError(`fixture not found for ${skillId}: ${caseId}`);
  }
}

export class LocalMockAdapter {
  constructor(repository) {
    this.repository = repository;
  }

  async run(request) {
    const fixture = await this.repository.loadFixture(request.skillId || request.skill_id, request.caseId || request.case_id || "happy-path");
    const skillId = request.skillId || request.skill_id;
    const payload = request.payload || {};
    validateAgainstSchema(payload, await this.repository.schema(skillId, "input"));
    const expected = fixture.expected_output;
    validateAgainstSchema(expected, await this.repository.schema(skillId, "output"));
    ensureCandidateBoundary(expected);
    return {
      adapter: "local-mock-js",
      skill_id: skillId,
      request_payload: payload,
      result: expected,
    };
  }
}

export class OfferHarvesterHttpAdapter {
  constructor(repository, options = {}) {
    this.repository = repository;
    this.baseUrl = (options.baseUrl || "").replace(/\/+$/, "");
    this.token = options.token || "";
    this.timeoutMs = options.timeoutMs || 30000;
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
  }

  async run(request) {
    const skillId = request.skillId || request.skill_id;
    const payload = request.payload || {};
    if (!this.baseUrl) {
      throw new HostAdapterError("baseUrl is required");
    }
    if (!this.fetchImpl) {
      throw new HostAdapterError("fetch is not available");
    }
    validateAgainstSchema(payload, await this.repository.schema(skillId, "input"));
    const response = await this.fetchImpl(`${this.baseUrl}/api/plugin/skills/${skillId}/run`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify(payload),
      signal: createTimeoutSignal(this.timeoutMs),
    });
    if (!response.ok) {
      throw new HostAdapterError(`Offer Harvester host returned HTTP ${response.status}`);
    }
    const result = await response.json();
    ensureCandidateBoundary(result);
    return {
      adapter: "offer-harvester-http-js",
      skill_id: skillId,
      request_payload: payload,
      result,
    };
  }

  headers() {
    const headers = {
      "Content-Type": "application/json",
    };
    if (this.token) {
      headers["X-Offer-Harvester-Plugin-Token"] = this.token;
      headers["X-Offer-Harvester-Plugin-Scopes"] = "advisor:report,skill:run";
    }
    return headers;
  }
}
