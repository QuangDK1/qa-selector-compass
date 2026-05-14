import type { PanelToBgMessage, ContentToBgMessage } from "./types";

const connections: Record<number, chrome.runtime.Port> = {};

console.log("[Background] Script loaded");

chrome.runtime.onConnect.addListener((port: chrome.runtime.Port) => {
  console.log("[Background] Port connected:", port.name);
  if (port.name !== "devtools") return;

  port.onMessage.addListener((msg: PanelToBgMessage) => {
    console.log("[Background] Message from panel:", msg);
    if (msg.type === "INIT") {
      connections[msg.tabId] = port;
      console.log("[Background] Panel registered for tab:", msg.tabId);
    }

    if (msg.type === "START_PICK") {
      console.log("[Background] START_PICK for tab:", msg.tabId);
      chrome.scripting.executeScript({
        target: { tabId: msg.tabId },
        files: ["content_script.js"]
      }).then(() => {
        console.log("[Background] Content script injected, sending START_INSPECTION");
        // After injecting, tell content script to start inspection
        chrome.tabs.sendMessage(msg.tabId, { type: "START_INSPECTION" });
      }).catch(err => {
        console.error("[Background] Failed to inject content script:", err);
      });
    }
  });

  port.onDisconnect.addListener(() => {
    for (const [tabId, p] of Object.entries(connections)) {
      if (p === port) delete connections[Number(tabId)];
    }
  });
});

chrome.runtime.onMessage.addListener(
  (msg: ContentToBgMessage, sender: chrome.runtime.MessageSender) => {
    console.log("[Background] Message from content script:", msg, "from tab:", sender.tab?.id);
    if (sender.tab?.id && connections[sender.tab.id]) {
      console.log("[Background] Forwarding to panel");
      connections[sender.tab.id].postMessage(msg);
    } else {
      console.log("[Background] No panel connection found for tab:", sender.tab?.id);
    }
  }
);
