# npm SDK Release

[简体中文](npm-release.zh-CN.md)

This runbook releases only the JavaScript SDK. The Web App is deployed
separately, and the MV3 extension is distributed through browser stores.

## Preconditions

- npm account has access to the `@offer-harvester` scope.
- Node.js 18 or later is installed.
- The worktree is clean and all checks pass.
- The release has been reviewed because publishing is public and immutable.

## Publish a beta

```bash
npm whoami
make verify
npm_config_cache=/tmp/offer-harvester-npm-cache npm pack --dry-run --workspace @offer-harvester/skills
npm publish --workspace @offer-harvester/skills --tag beta --access public
```

The package metadata also sets `publishConfig.access=public` and
`publishConfig.tag=beta`, so the explicit flags are a defensive confirmation.

## Verify after publishing

```bash
mkdir -p /tmp/offer-harvester-skills-smoke
cd /tmp/offer-harvester-skills-smoke
npm init -y
npm install @offer-harvester/skills@beta
node --input-type=module -e 'import("@offer-harvester/skills").then(() => console.log("SDK import passed"))'
npm view @offer-harvester/skills dist-tags
```

Do not publish secrets, workspace data, browser extension settings, or OAuth
credentials. Use npm CLI authentication or a CI secret; never commit tokens.
