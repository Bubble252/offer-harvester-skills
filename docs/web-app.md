# Skill Web App

[简体中文](web-app.zh-CN.md)

`apps/web/` is a Vite, React, and TypeScript workbench for the three Product Skills:

- Contact Email Coach
- Advisor Due Diligence
- Recommendation Letter Helper

It uses the same browser-safe SDK client as integrations. The interface follows a four-state
flow: context, strategy, candidate, and review/export.

## Run Locally

```bash
npm install
npm --prefix apps/web run dev
```

Open the local Vite address printed by the command. The default mode is **Demo** and only creates
a synthetic candidate in the browser. Draft form values and the host URL are stored locally in
browser storage; the plugin token is kept in memory for the current page session only.

## Connect A Host

Switch to **Host** mode and supply:

- the Offer Harvester API base URL;
- a separate scoped plugin token when the host runs in token mode.

The app calls only `/api/plugin/skills/{skill_id}/run`. The browser SDK rejects a response unless
it keeps `no_send=true`, `requires_user_confirmation=true`, and a valid candidate status.

The Web App cannot choose a host workspace, save a trusted profile fact, update a tracker,
promote memory, submit an application, or send a message.

## Build

```bash
npm --prefix apps/web run build
```

The output is static and lives in `apps/web/dist/`, which is intentionally not committed.
