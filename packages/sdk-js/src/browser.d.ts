export type CandidateStatus = "candidate" | "needs_review" | "blocked";

export class SkillSdkError extends Error {}
export class SchemaValidationError extends SkillSdkError {}
export class HostAdapterError extends SkillSdkError {}

export function buildRequestPayload(skillId: string, raw?: Record<string, unknown>): Record<string, unknown>;
export function validateAgainstSchema(payload: Record<string, unknown>, schema: Record<string, unknown>): void;
export function collectSchemaErrors(payload: Record<string, unknown>, schema: Record<string, unknown>): string[];
export function ensureCandidateBoundary(result: Record<string, unknown>): void;

export class OfferHarvesterBrowserClient {
  constructor(options?: {
    baseUrl?: string;
    token?: string;
    timeoutMs?: number;
    fetchImpl?: typeof fetch;
  });
  runSkill(skillId: string, rawPayload?: Record<string, unknown>): Promise<Record<string, unknown>>;
  captureBrowserEvidence(payload: {
    source_url: string;
    page_title?: string;
    selected_text: string;
  }): Promise<Record<string, unknown>>;
}
