const form = document.querySelector("#settings");
const baseUrl = document.querySelector("#api-base-url");
const token = document.querySelector("#plugin-token");
const status = document.querySelector("#status");

const settings = await chrome.storage.sync.get(["apiBaseUrl", "pluginToken"]);
baseUrl.value = settings.apiBaseUrl || "http://127.0.0.1:8000";
token.value = settings.pluginToken || "";

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  await chrome.storage.sync.set({
    apiBaseUrl: baseUrl.value.replace(/\/+$/, ""),
    pluginToken: token.value,
  });
  status.textContent = "Connection saved.";
});
