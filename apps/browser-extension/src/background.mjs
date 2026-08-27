chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.set({ offerHarvesterExtensionVersion: "0.1.0" });
});
