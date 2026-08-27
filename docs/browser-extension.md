# Browser Companion

[简体中文](browser-extension.zh-CN.md)

`apps/browser-extension/` is a Chrome and Edge Manifest V3 extension. It captures only text the
user has selected on the active public `http(s)` page, then sends it to the Offer Harvester host
as an unverified evidence candidate.

## Build And Load

```bash
npm --prefix apps/browser-extension run build
```

In Chrome or Edge:

1. Open the extensions page.
2. Enable developer mode.
3. Choose **Load unpacked**.
4. Select `apps/browser-extension/dist/`.
5. Open the extension options page and set the Offer Harvester URL. Add a separate plugin token
   only when the host requires token auth.

## Permission Boundary

The manifest asks only for:

- `activeTab`: temporary access after the user opens the popup;
- `scripting`: read the current selection after the user clicks Capture;
- `storage`: save the host URL and optional plugin token in extension storage.

It has no broad host permission, no background crawler, no login-wall bypass, no automatic page
collection, and no email access. The extension never sends a message or writes an advisor fact.

It calls only `/api/plugin/browser/evidence-candidates`. The host stores a candidate with
`no_send=true`, `requires_user_confirmation=true`, and `unverified_browser_capture`; normal
source review is still required before a fact is trusted.
