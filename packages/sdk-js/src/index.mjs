export class SkillSdkError extends Error {}

export class SchemaValidationError extends SkillSdkError {}

export class HostAdapterError extends SkillSdkError {}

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

export function validateAgainstSchema(payload, schema) {
  if (schema?.type !== "object") {
    throw new SchemaValidationError("only object schemas are supported");
  }
  validateValue("$", payload, schema);
}

export function collectSchemaErrors(payload, schema) {
  try {
    validateAgainstSchema(payload, schema);
    return [];
  } catch (error) {
    if (error instanceof SchemaValidationError) {
      return [error.message];
    }
    throw error;
  }
}

function validateValue(path, value, rules) {
  if (Object.prototype.hasOwnProperty.call(rules, "const") && value !== rules.const) {
    throw new SchemaValidationError(`${path} must be ${JSON.stringify(rules.const)}`);
  }
  if (rules.enum && !rules.enum.includes(value)) {
    throw new SchemaValidationError(`${path} must be one of ${rules.enum.join(", ")}`);
  }
  if (rules.type && !matchesType(value, rules.type)) {
    throw new SchemaValidationError(`${path} must be ${rules.type}`);
  }
  if (rules.type === "object") {
    const objectValue = value || {};
    const properties = rules.properties || {};
    if (rules.additionalProperties === false) {
      const extra = Object.keys(objectValue).filter((key) => !Object.prototype.hasOwnProperty.call(properties, key)).sort();
      if (extra.length > 0) {
        throw new SchemaValidationError(`${path} has unexpected fields: ${extra.join(", ")}`);
      }
    }
    for (const field of rules.required || []) {
      if (!Object.prototype.hasOwnProperty.call(objectValue, field)) {
        throw new SchemaValidationError(`${path}.${field} is required`);
      }
    }
    for (const [field, fieldRules] of Object.entries(properties)) {
      if (Object.prototype.hasOwnProperty.call(objectValue, field)) {
        validateValue(`${path}.${field}`, objectValue[field], fieldRules);
      }
    }
  }
  if (rules.type === "array" && rules.items) {
    for (const [index, item] of value.entries()) {
      validateValue(`${path}[${index}]`, item, rules.items);
    }
  }
  if (rules.type === "string" && rules.minLength && value.length < rules.minLength) {
    throw new SchemaValidationError(`${path} is shorter than minLength`);
  }
}

function matchesType(value, expectedType) {
  if (expectedType === "object") {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }
  if (expectedType === "array") {
    return Array.isArray(value);
  }
  if (expectedType === "string") {
    return typeof value === "string";
  }
  if (expectedType === "boolean") {
    return typeof value === "boolean";
  }
  if (expectedType === "number") {
    return typeof value === "number" && Number.isFinite(value);
  }
  if (expectedType === "integer") {
    return Number.isInteger(value);
  }
  return true;
}

export function buildRequestPayload(skillId, raw = {}) {
  if (raw && raw.input && typeof raw.input === "object") {
    return buildRequestPayload(skillId, raw.input);
  }
  if (skillId === "contact-email-coach") {
    return {
      target_id: raw.target_id || "",
      advisor_id: raw.advisor_id || "",
      mode: raw.mode || "new",
      notes: raw.notes || "",
    };
  }
  if (skillId === "advisor-due-diligence") {
    return {
      advisor_id: raw.advisor_id || "",
      target_id: raw.target_id || "",
      mode: raw.mode || "",
      notes: raw.notes || "",
    };
  }
  if (skillId === "recommendation-letter-helper") {
    return {
      target_id: raw.target_id || "",
      mode: raw.mode || "request_and_packet",
      recommender_name: raw.recommender_name || "",
      relationship: raw.relationship || "",
      notes: raw.notes || "",
    };
  }
  throw new HostAdapterError(`unknown skill id: ${skillId}`);
}

export function ensureCandidateBoundary(result) {
  if (result?.no_send !== true) {
    throw new HostAdapterError("host result must preserve no_send=true");
  }
  if (result?.requires_user_confirmation !== true) {
    throw new HostAdapterError("host result must require user confirmation");
  }
  if (!["candidate", "needs_review", "blocked"].includes(result?.candidate_status)) {
    throw new HostAdapterError("host result has invalid candidate_status");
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
      signal: abortSignal(this.timeoutMs),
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

function abortSignal(timeoutMs) {
  if (!globalThis.AbortController) {
    return undefined;
  }
  const controller = new AbortController();
  setTimeout(() => controller.abort(), timeoutMs).unref?.();
  return controller.signal;
}
