export class SkillSdkError extends Error {}

export class SchemaValidationError extends SkillSdkError {}

export class HostAdapterError extends SkillSdkError {}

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
      const extra = Object.keys(objectValue)
        .filter((key) => !Object.prototype.hasOwnProperty.call(properties, key))
        .sort();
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

export function createTimeoutSignal(timeoutMs) {
  if (!globalThis.AbortController || !timeoutMs) {
    return undefined;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (typeof timer?.unref === "function") {
    timer.unref();
  }
  return controller.signal;
}
