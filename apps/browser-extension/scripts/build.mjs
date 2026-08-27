import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repositoryRoot = resolve(appRoot, "../..");
const dist = resolve(appRoot, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(resolve(dist, "icons"), { recursive: true });
await mkdir(resolve(dist, "vendor"), { recursive: true });

for (const filename of ["manifest.json"]) {
  await cp(resolve(appRoot, filename), resolve(dist, filename));
}
for (const filename of [
  "background.mjs",
  "popup.html",
  "popup.css",
  "popup.mjs",
  "options.html",
  "options.css",
  "options.mjs",
]) {
  await cp(resolve(appRoot, "src", filename), resolve(dist, filename));
}
await cp(resolve(appRoot, "icons", "offer-harvester-logo.png"), resolve(dist, "icons", "offer-harvester-logo.png"));
await cp(resolve(repositoryRoot, "packages", "sdk-js", "src", "browser.mjs"), resolve(dist, "vendor", "browser.mjs"));
await cp(resolve(repositoryRoot, "packages", "sdk-js", "src", "core.mjs"), resolve(dist, "vendor", "core.mjs"));
