# 独立发布准备度

[English](standalone-readiness.md)

本仓库让三个 Product Skill 具备未来独立发布的准备，同时保持当前运行边界不被夸大。

## 什么叫准备完成

一个 Skill 达到 standalone-ready，需要具备：

- 精炼的 `SKILL.md`；
- `agents/openai.yaml` UI 元数据；
- `references/contract.md` 人类可读契约；
- `skill.manifest.json`；
- JSON 输入和输出 schema；
- 至少三套完全虚构 fixtures，覆盖 `candidate`、`needs_review` 和 `blocked`；
- 用于公开文档的 examples；
- 能验证这些文件存在并保持 no-send 边界的检查器。

## 不代表什么

standalone-ready 不等于可以绕过宿主。当前包仍需要 Offer Harvester 控制面处理私有资料、证据审计、
可信写入和用户确认。本地 Web App 与浏览器扩展可以执行或采集候选项，但不拥有可信状态。

## 校验

```bash
make verify
```

检查器会拒绝缺失 manifest、缺失 schema、fixture 覆盖不足、类似真实邮箱、URL、API key、不安全写入，以及单个 Skill 目录内误放 `README.md`。

## Runner 里程碑

本仓库现在包含 Python package 和 CLI 骨架：

- `pyproject.toml` 与 `setup.py`，用于本地 editable 安装。
- `src/offer_harvester_skills/`，用于 catalog 读取、schema 校验、fixture 校验、mock 执行和 Offer Harvester HTTP 宿主调用。
- `offer-harvester-skill` 命令行入口。
- `tests/`，用于 runner 与 adapter 兼容性检查。

这只是 runner 基础，不是公开 PyPI 发布。等 host adapter 契约和 schema 兼容性至少连续两个版本稳定后，再手动发布 package。

## SDK 里程碑

仓库还包含 `packages/sdk-js/`：零依赖、Node 18+ 的 TypeScript-facing SDK，并提供浏览器安全
client。`apps/web/` 是 Vite React 工作台，`apps/browser-extension/` 是可手动加载的 Chrome/Edge
MV3 扩展。公开 npm 发布和商店上架仍保持手动，直到 host 兼容性至少连续两个兼容版本得到验证。
