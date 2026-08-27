import { OfferHarvesterBrowserClient } from "./vendor/browser.mjs";

const selection = document.querySelector("#selection");
const pageTitle = document.querySelector("#page-title");
const selectionStatus = document.querySelector("#selection-status");
const status = document.querySelector("#status");
const captureButton = document.querySelector("#capture");
const saveButton = document.querySelector("#save");
const optionsButton = document.querySelector("#open-options");

let capture = null;

optionsButton.addEventListener("click", () => chrome.runtime.openOptionsPage());
captureButton.addEventListener("click", captureCurrentSelection);
saveButton.addEventListener("click", saveEvidenceCandidate);

async function captureCurrentSelection() {
  setStatus("");
  saveButton.disabled = true;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.startsWith("http")) {
    setStatus("Open a public http(s) page before capturing evidence.", "error");
    return;
  }
  try {
    const [execution] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        sourceUrl: window.location.href,
        pageTitle: document.title,
        selectedText: window.getSelection()?.toString().trim() || "",
      }),
    });
    const value = execution.result;
    if (!value?.selectedText) {
      setStatus("Select the relevant public text on the page first.", "error");
      return;
    }
    capture = {
      source_url: value.sourceUrl,
      page_title: value.pageTitle,
      selected_text: value.selectedText.slice(0, 12000),
    };
    pageTitle.textContent = value.pageTitle || value.sourceUrl;
    selection.value = capture.selected_text;
    selectionStatus.textContent = `${capture.selected_text.length} characters ready for review.`;
    saveButton.disabled = false;
  } catch (error) {
    setStatus(error instanceof Error ? error.message : String(error), "error");
  }
}

async function saveEvidenceCandidate() {
  if (!capture) {
    return;
  }
  const settings = await chrome.storage.sync.get(["apiBaseUrl", "pluginToken"]);
  if (!settings.apiBaseUrl) {
    setStatus("Set the Offer Harvester URL in connection settings first.", "error");
    return;
  }
  setStatus("Saving reviewable candidate...");
  saveButton.disabled = true;
  try {
    const client = new OfferHarvesterBrowserClient({
      baseUrl: settings.apiBaseUrl,
      token: settings.pluginToken || "",
    });
    const result = await client.captureBrowserEvidence(capture);
    setStatus(`Candidate ${result.candidate_id} saved for user review.`, "success");
  } catch (error) {
    setStatus(error instanceof Error ? error.message : String(error), "error");
  } finally {
    saveButton.disabled = false;
  }
}

function setStatus(message, kind = "") {
  status.textContent = message;
  status.className = kind;
}
