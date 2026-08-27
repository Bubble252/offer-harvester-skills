export type CandidateStatus = "candidate" | "needs_review" | "blocked";

export interface CatalogSkill {
  skill_id: string;
  category: string;
  status: string;
  version: string;
  path: string;
  no_send: boolean;
  write_permissions: string[];
  manifest: string;
  display_name?: string;
  display_name_zh?: string;
  dsh_tool?: string;
}

export interface SkillCatalog {
  schema_version: string;
  catalog_version: string;
  skills: CatalogSkill[];
}

export interface SkillRunRequest {
  skillId?: string;
  skill_id?: string;
  payload: Record<string, unknown>;
  caseId?: string;
  case_id?: string;
}

export interface SkillRunResult {
  adapter: string;
  skill_id: string;
  request_payload: Record<string, unknown>;
  result: Record<string, unknown>;
}

export class SkillSdkError extends Error {}
export class SchemaValidationError extends SkillSdkError {}
export class HostAdapterError extends SkillSdkError {}

export function loadJsonFile(relativePath: string, options?: { root?: string }): Promise<Record<string, unknown>>;

export class SkillRepository {
  constructor(options?: {
    root?: string;
    catalog?: SkillCatalog;
    manifests?: Record<string, Record<string, unknown>>;
    schemas?: Record<string, Record<string, unknown>>;
  });
  catalog(): Promise<SkillCatalog>;
  productSkills(): Promise<CatalogSkill[]>;
  getSkill(skillId: string): Promise<CatalogSkill>;
  manifest(skillId: string): Promise<Record<string, unknown>>;
  schema(skillId: string, schemaKind: "input" | "output" | string): Promise<Record<string, unknown>>;
  fixturePaths(skillId: string): Promise<string[]>;
  loadFixture(skillId: string, caseId: string): Promise<Record<string, unknown>>;
}

export function validateAgainstSchema(payload: Record<string, unknown>, schema: Record<string, unknown>): void;
export function collectSchemaErrors(payload: Record<string, unknown>, schema: Record<string, unknown>): string[];
export function buildRequestPayload(skillId: string, raw?: Record<string, unknown>): Record<string, unknown>;
export function ensureCandidateBoundary(result: Record<string, unknown>): void;

export class LocalMockAdapter {
  constructor(repository: SkillRepository);
  run(request: SkillRunRequest): Promise<SkillRunResult>;
}

export class OfferHarvesterHttpAdapter {
  constructor(repository: SkillRepository, options?: {
    baseUrl?: string;
    token?: string;
    timeoutMs?: number;
    fetchImpl?: typeof fetch;
  });
  run(request: SkillRunRequest): Promise<SkillRunResult>;
  headers(): Record<string, string>;
}
