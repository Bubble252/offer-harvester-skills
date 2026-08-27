# 浏览器伴侣扩展

[English](browser-extension.md)

`apps/browser-extension/` 是 Chrome 和 Edge 的 Manifest V3 扩展。它只读取用户在当前公开
`http(s)` 页面上明确选中的文本，再把文本提交给 Offer Harvester 宿主，保存为未验证的证据候选项。

## 构建与加载

```bash
npm --prefix apps/browser-extension run build
```

在 Chrome 或 Edge 中：

1. 打开扩展程序页面。
2. 开启开发者模式。
3. 选择**加载已解压的扩展程序**。
4. 选择 `apps/browser-extension/dist/`。
5. 打开扩展选项页，填写 Offer Harvester 地址；只有宿主要求 token 鉴权时才填写独立 plugin token。

## 权限边界

manifest 只申请：

- `activeTab`：用户打开 popup 后对当前标签页的临时访问；
- `scripting`：用户点击捕获后读取当前选区；
- `storage`：在 extension storage 中保存宿主地址和可选 token。

它没有宽泛 host permission、后台爬虫、登录墙绕过、自动页面采集或邮箱访问。扩展不会发送消息，也
不会写入导师事实。

它只调用 `/api/plugin/browser/evidence-candidates`。宿主保存的候选项带有 `no_send=true`、
`requires_user_confirmation=true` 和 `unverified_browser_capture`；页面文本仍要经过正常来源审查
才能成为可信事实。
