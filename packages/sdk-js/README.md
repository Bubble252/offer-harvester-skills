# @offer-harvester/skills

[简体中文](#简体中文)

Typed ESM SDK for Offer Harvester Product Skill contracts.

This beta package is the browser-safe, host-facing contract layer shared by
standalone Skill web apps, browser extensions, and compatible agent hosts. It
has no runtime dependencies and requires Node.js 18 or later.

## Install

```bash
npm install @offer-harvester/skills@beta
```

## Use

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

Use `@offer-harvester/skills/browser` for the browser-safe host client.

## Safety Boundary

The SDK only supports candidate-producing requests. It rejects host responses
unless they preserve `no_send=true` and `requires_user_confirmation=true`.
It cannot send email, contact advisors, submit applications, or write trusted
profile, tracker, memory, or public-knowledge records.

## Status

`0.1.0-beta.1` is a public beta. The API may change before `1.0.0`.
See the repository documentation for host integration and the three Product
Skills: contact email coach, advisor due diligence, and recommendation letter
helper.

## 简体中文

这是 Offer Harvester Product Skill 协议的 TypeScript ESM SDK。它面向
独立 Skill Web App、浏览器扩展和兼容 Agent Host，要求 Node.js 18+，没有运行时依赖。

安装：

```bash
npm install @offer-harvester/skills@beta
```

SDK 只能发起候选结果请求。只有响应同时保留
`no_send=true` 和 `requires_user_confirmation=true` 时才会被接受。
它不能发邮件、联系导师、提交申请，也不能直接写入正式 profile、tracker、memory
或 public KB。

当前 `0.1.0-beta.1` 为公开 Beta，正式稳定 API 会在后续版本确定。
