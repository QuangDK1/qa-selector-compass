// devtools_init.ts

const tabId = chrome.devtools.inspectedWindow.tabId;

const port = chrome.runtime.connect({ name: "devtools" });
port.postMessage({ type: "INIT", tabId });

chrome.devtools.panels.create(
  "Selector Compass",
  "icon32.png",
  "index.html"
);
