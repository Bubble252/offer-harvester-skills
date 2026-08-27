import {
  HostAdapterError,
  buildRequestPayload,
  createTimeoutSignal,
  ensureCandidateBoundary,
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

export class OfferHarvesterBrowserClient {
  constructor(options = {}) {
    this.baseUrl = (options.baseUrl || "").replace(/\/+$/, "");
    this.token = options.token || "";
    this.timeoutMs = options.timeoutMs || 30000;
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
  }

  async runSkill(skillId, rawPayload = {}) {
    const result = await this.request(
      `/api/plugin/skills/${encodeURIComponent(skillId)}/run`,
      buildRequestPayload(skillId, rawPayload),
      "skill:run,advisor:report",
    );
    ensureCandidateBoundary(result);
    return result;
  }

  async captureBrowserEvidence(payload) {
    const result = await this.request(
      "/api/plugin/browser/evidence-candidates",
      payload,
      "advisor:report",
    );
    if (
      !result?.candidate_id ||
      result?.status !== "candidate" ||
      result?.no_send !== true ||
      result?.requires_user_confirmation !== true
    ) {
      throw new HostAdapterError(
        "host browser evidence response must remain a confirmable no-send candidate",
      );
    }
    return result;
  }

  async request(path, payload, scopes) {
    if (!this.baseUrl) {
      throw new HostAdapterError("baseUrl is required");
    }
    if (!this.fetchImpl) {
      throw new HostAdapterError("fetch is not available");
    }
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: this.headers(scopes),
      body: JSON.stringify(payload),
      signal: createTimeoutSignal(this.timeoutMs),
    });
    if (!response.ok) {
      let detail = "";
      try {
        const errorPayload = await response.json();
        detail = errorPayload?.detail ? `: ${errorPayload.detail}` : "";
      } catch {
        // Keep the typed HTTP error if a proxy returned non-JSON output.
      }
      throw new HostAdapterError(`Offer Harvester host returned HTTP ${response.status}${detail}`);
    }
    return response.json();
  }

  headers(scopes) {
    const headers = {
      "Content-Type": "application/json",
    };
    if (this.token) {
      headers["X-Offer-Harvester-Plugin-Token"] = this.token;
      headers["X-Offer-Harvester-Plugin-Scopes"] = scopes;
    }
    return headers;
  }
}
