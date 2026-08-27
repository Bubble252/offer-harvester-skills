# Skill Web App

[English](web-app.md)

`apps/web/` 是面向三个 Product Skill 的 Vite、React、TypeScript 工作台：

- 套磁信教练
- 导师尽调
- 推荐信助手

它与其他集成共用浏览器安全 SDK client。界面按四个状态组织：上下文、策略、候选稿、审查与导出。

## 本地运行

```bash
npm install
npm --prefix apps/web run dev
```

打开命令输出的本地 Vite 地址。默认是**演示模式**，只在浏览器中生成完全虚构的候选项。表单草稿和
宿主地址保存在浏览器本地存储；插件 token 只保留在当前页面内存中。

## 连接宿主

切换到**宿主模式**，填写：

- Offer Harvester API 基础地址；
- 宿主为 token 模式时使用的独立 scoped plugin token。

页面只调用 `/api/plugin/skills/{skill_id}/run`。浏览器 SDK 会拒绝不满足
`no_send=true`、`requires_user_confirmation=true` 和合法候选状态的响应。

Web App 不能选择宿主 workspace、写入可信 profile fact、更新 tracker、提升 memory、提交申请或发送消息。

## 构建

```bash
npm --prefix apps/web run build
```

输出是静态文件，位于 `apps/web/dist/`，按设计不提交。
