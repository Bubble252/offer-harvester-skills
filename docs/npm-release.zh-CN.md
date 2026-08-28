# npm SDK 发布

[English](npm-release.md)

本流程只发布 JavaScript SDK。Web App 需要单独部署，MV3 浏览器扩展需要通过浏览器商店分发。

## 前置条件

- npm 账号拥有 `@offer-harvester` scope 的发布权限。
- 已安装 Node.js 18 或更高版本。
- 工作区干净，且全部检查通过。
- 发布前已完成审阅，因为 npm 公开发布不可覆盖或撤回同版本。

## 发布 Beta

```bash
npm whoami
make verify
npm_config_cache=/tmp/offer-harvester-npm-cache npm pack --dry-run --workspace @offer-harvester/skills
npm publish --workspace @offer-harvester/skills --tag beta --access public
```

包元数据也写入了 `publishConfig.access=public` 和
`publishConfig.tag=beta`；命令行参数用于再次明确发布意图。

## 发布后验证

```bash
mkdir -p /tmp/offer-harvester-skills-smoke
cd /tmp/offer-harvester-skills-smoke
npm init -y
npm install @offer-harvester/skills@beta
node --input-type=module -e 'import("@offer-harvester/skills").then(() => console.log("SDK import passed"))'
npm view @offer-harvester/skills dist-tags
```

不得发布密钥、workspace 数据、浏览器扩展配置或 OAuth 凭据。认证使用 npm CLI
或 CI Secret，绝不提交 Token。
