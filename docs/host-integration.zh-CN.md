# 宿主集成

[English](host-integration.md)

Offer Harvester Skills 在包层面尽量保持宿主无关，但 Product Skill 需要宿主才能安全执行。

## 宿主职责

宿主必须提供：

- target、profile、advisor 和 evidence 上下文；
- 私有 profile 字段的确认状态；
- 材料审查和 EvidenceAudit；
- candidate-only 持久化；
- 可见的 risk tags 和 blocked reasons；
- 任何真实外部动作之前的用户复核步骤。

## Adapter 契约

宿主 adapter 应该：

1. 读取 `skills/catalog.json`；
2. 加载所选 `skill.manifest.json`；
3. 根据 `schemas/input.schema.json` 校验输入；
4. 执行宿主受控工作流；
5. 根据 `schemas/output.schema.json` 校验输出；
6. 只持久化 candidate execution 记录；
7. 向用户展示证据和 no-send 边界。

Python runner 第一版提供两个 adapter：

- `LocalMockAdapter`：校验输入并返回 synthetic fixture 输出。
- `OfferHarvesterHTTPAdapter`：调用 Offer Harvester 宿主的 `/api/plugin/skills/{skill_id}/run`，并拒绝不保持 `no_send=true` 和 `requires_user_confirmation=true` 的响应。

## JavaScript SDK

`packages/sdk-js/` 为 Node 18+ 宿主和浏览器 client 提供同样的低风险边界：

- `SkillRepository` 读取 catalog、manifest、schema 和 synthetic fixture。
- `buildRequestPayload` 规范化当前三个 Product Skill 的 payload。
- `LocalMockAdapter` 校验基于 fixture 的 candidate 流程。
- `OfferHarvesterHttpAdapter` 只调用 `/api/plugin/skills/{skill_id}/run`。
- `OfferHarvesterBrowserClient` 执行候选 Skill，或只通过宿主的浏览器证据候选接口保存用户选中的
  公开网页文本。

该 package 是尚未发布的 TypeScript-facing SDK：零运行时依赖、ESM JavaScript 和 `.d.ts`
类型声明。它不能选择 workspace、保留私有 profile 原始资料，也不能把 candidate 变成可信写入。

## 禁止的宿主捷径

宿主 adapter 不能让 Skill 结果绕过正常 Offer Harvester 复核门槛去发送邮件、提交申请、冒充推荐人、覆盖 confirmed facts 或提升 memory。
