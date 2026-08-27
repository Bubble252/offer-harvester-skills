# Offer Harvester Skills

[English](README.md)

这是 [Offer Harvester](https://github.com/Bubble252/offer-harvester) 保研 / 硕士申请工作流的 standalone-ready Skill 包仓库。

本仓库是 Product Skill 的独立孵化区。这些包已经具备独立版本、测试、审查和未来拆成单仓的基础，但当前仍依赖 Offer Harvester 控制面来处理 workspace 访问、证据审计、隐私路由和 candidate 写入。

## Skills

| Skill | 适用任务 | 候选包名 | 状态 |
| --- | --- | --- | --- |
| `contact-email-coach` | 生成并审查导师套磁邮件候选稿 | `offer-harvester-skill-contact-email-coach` | 可拆仓准备完成，仍在孵化 |
| `advisor-due-diligence` | 审查导师身份、证据覆盖、缺口和风险信号 | `offer-harvester-skill-advisor-due-diligence` | 可拆仓准备完成，仍在孵化 |
| `recommendation-letter-helper` | 准备推荐请求和仅供参考的事实素材包 | `offer-harvester-skill-recommendation-letter-helper` | 可拆仓准备完成，仍在孵化 |

所有 Skill 都是 `candidate-only` 和 `no-send`。Skill 不能发送邮件、联系导师、提交申请、冒充推荐人、覆盖 confirmed profile、修改 tracker 状态或提升 memory。

## 仓库结构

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
```

每个 Skill 包包含：

- `SKILL.md`
- `agents/openai.yaml`
- `references/contract.md`
- `skill.manifest.json`
- `schemas/input.schema.json`
- `schemas/output.schema.json`
- 至少三套完全虚构 fixtures
- 公开最小示例

## 校验

```bash
make verify
```

该命令会运行 standalone readiness 检查、打印受 manifest 约束的导出清单、编译 Python 工具，并检查文本空白问题。

## TypeScript-facing SDK

仓库在 [`packages/sdk-js/`](packages/sdk-js/) 提供零依赖、Node 18+ 的 SDK 骨架。这是未来
DSH 宿主、浏览器插件和独立 Skill Web App 共用的契约层。

```bash
npm --prefix packages/sdk-js test
```

SDK 提供 catalog / manifest 读取、轻量 JSON Schema 校验、请求 payload 构造、local mock
adapter 和 Offer Harvester HTTP adapter。HTTP adapter 只调用 candidate endpoint，并拒绝不保留
`no_send=true` 与 `requires_user_confirmation=true` 的宿主响应。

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

当前不是 npm registry 的公开发布版本。运行时使用 ESM JavaScript 和 `.d.ts` 类型声明，先固定
契约；等 SDK 被真实宿主使用并稳定后，再加入 TypeScript 编译、bundle 和公开发布流程。

## 本地 CLI

以 editable 模式安装 runner：

```bash
python3 -m venv .venv
.venv/bin/python -m pip install --no-use-pep517 -e .
```

在旧版或离线 pip 环境中使用 `--no-use-pep517`。该 package 没有运行时依赖。

常用命令：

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

HTTP adapter 与 Offer Harvester 的 candidate endpoint 保持同一形状：

```bash
offer-harvester-skill run --skill advisor-due-diligence \
  --adapter http \
  --base-url http://127.0.0.1:8000 \
  --token "$OFFER_HARVESTER_PLUGIN_TOKEN" \
  --input advisor-input.json
```

HTTP 模式只调用 `/api/plugin/skills/{skill_id}/run`，并且仍要求宿主返回 `no_send=true` 与 `requires_user_confirmation=true`。

## 宿主集成

这些 Skill 设计为由 Offer Harvester Skill Lab 或 DeepSeek Harness adapter 这类宿主调用。见 [宿主集成](docs/host-integration.zh-CN.md)。

它们当前还不是独立应用、已发布的 npm/PyPI 包、浏览器插件或 OAuth/邮件客户端。
