import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { Target, RefreshCw, AlertCircle, Play, Code, Copy, Check } from 'lucide-react';
import { SelectorCard } from './components/SelectorCard.tsx';
import { GeneratedSelectors } from './utils/selectorGenerator.ts';
import './index.css';

const PopupApp: React.FC = () => {
  const [isInspecting, setIsInspecting] = useState(false);
  const [selectedElement, setSelectedElement] = useState<GeneratedSelectors | null>(null);
  const [currentTabId, setCurrentTabId] = useState<number | null>(null);
  const [showPersistentPanel, setShowPersistentPanel] = useState(false);

  useEffect(() => {
    // Get current tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        setCurrentTabId(tabs[0].id);
      }
    });

    // Load settings from storage
    chrome.storage.local.get(['lastSelectedElement', 'showPersistentPanel'], (result) => {
      if (result.lastSelectedElement) {
        console.log("[Popup] Loaded from storage:", result.lastSelectedElement);
        setSelectedElement(result.lastSelectedElement as GeneratedSelectors);
      }
      if (result.showPersistentPanel !== undefined) {
        setShowPersistentPanel(!!result.showPersistentPanel);
      }
    });

    // Listen for messages from content script
    const listener = (message: any, sender: chrome.runtime.MessageSender) => {
      console.log("[Popup] Received message:", message);
      if (message.type === 'ELEMENT_SELECTED') {
        setSelectedElement(message.payload);
        setIsInspecting(false);
        // Save to storage
        chrome.storage.local.set({ lastSelectedElement: message.payload });
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  const startPicking = () => {
    if (!currentTabId) {
      alert('No active tab found');
      return;
    }

    console.log("[Popup] Starting picker on tab:", currentTabId);
    
    // Inject content script
    chrome.scripting.executeScript({
      target: { tabId: currentTabId },
      files: ['content_script.js']
    }).then(() => {
      console.log("[Popup] Content script injected, sending START_INSPECTION");
      // Send message to start inspection with panel mode
      chrome.tabs.sendMessage(currentTabId, { 
        type: 'START_INSPECTION',
        persistentPanel: showPersistentPanel 
      });
      setIsInspecting(true);
    }).catch(err => {
      console.error("[Popup] Failed to inject content script:", err);
      alert('Failed to inject content script. Make sure you are on a valid web page.');
    });
  };

  const togglePersistentPanel = () => {
    const newValue = !showPersistentPanel;
    setShowPersistentPanel(newValue);
    chrome.storage.local.set({ showPersistentPanel: newValue });
  };

  const handleReset = () => {
    setSelectedElement(null);
    setIsInspecting(false);
    // Clear from storage
    chrome.storage.local.remove(['lastSelectedElement']);
  };

  return (
    <div className="min-h-full bg-slate-950 text-slate-200 font-sans selection:bg-purple-500 selection:text-white flex flex-col">
      {/* Header */}
      <header className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-indigo-600 rounded flex items-center justify-center">
            <Target size={14} className="text-white" />
          </div>
          <h1 className="font-bold text-sm tracking-tight text-slate-100">QA Compass</h1>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={isInspecting ? handleReset : startPicking}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded transition-all ${
              isInspecting 
                ? 'bg-red-500/10 text-red-400 border border-red-500/50' 
                : 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-900/20'
            }`}
          >
            <Target size={14} />
            {isInspecting ? 'Cancel' : 'Pick Element'}
          </button>
          {selectedElement && (
            <button 
              onClick={handleReset}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
              title="Clear Selection"
            >
              <RefreshCw size={14} />
            </button>
          )}
        </div>
      </header>

      {/* Settings */}
      <div className="px-4 py-2 bg-slate-900/50 border-b border-slate-800">
        <label className="flex items-center gap-2 cursor-pointer">
          <input 
            type="checkbox" 
            checked={showPersistentPanel}
            onChange={togglePersistentPanel}
            className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-purple-600 focus:ring-purple-500 focus:ring-offset-slate-900"
          />
          <span className="text-xs text-slate-300">Show persistent panel on page</span>
        </label>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4">
        {!selectedElement ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center py-10">
            <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center mb-4 border border-slate-800">
              <Target size={32} className="opacity-20" />
            </div>
            <p className="text-sm font-medium text-slate-400 mb-1">No Element Selected</p>
            <p className="text-xs max-w-[280px]">
              {isInspecting 
                ? 'Go back to the page and click on any element to inspect it. The popup will close when you click, but you can reopen it to see the result.' 
                : 'Click "Pick Element" button and then click on any element in the page.'}
            </p>
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            
            {/* Element Summary */}
            <div className="mb-6 pb-4 border-b border-slate-800">
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-2xl font-bold text-white font-mono text-purple-400">{`<${selectedElement.tagName}>`}</span>
                {selectedElement.text && (
                  <span className="text-sm text-slate-400 truncate max-w-[200px]">"{selectedElement.text}"</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedElement.attributes['id'] && (
                  <span className="px-2 py-0.5 bg-blue-900/30 text-blue-400 text-[10px] rounded border border-blue-900/50 font-mono">
                    #{selectedElement.attributes['id']}
                  </span>
                )}
                {selectedElement.className && (
                  <span className="px-2 py-0.5 bg-emerald-900/30 text-emerald-400 text-[10px] rounded border border-emerald-900/50 font-mono">
                    {selectedElement.className}
                  </span>
                )}
              </div>
            </div>

            {/* Framework Selectors */}
            <div className="space-y-6">
              
              <section>
                <div className="flex items-center gap-2 mb-3 text-slate-100 text-xs font-bold uppercase tracking-wider">
                  <Play size={14} className="text-green-500" /> Playwright
                </div>
                <SelectorCard 
                  label="Locator" 
                  value={selectedElement.playwright} 
                  description="Recommended locator strategy"
                />
              </section>

              <section>
                <div className="flex items-center gap-2 mb-3 text-slate-100 text-xs font-bold uppercase tracking-wider">
                  <Code size={14} className="text-blue-500" /> General
                </div>
                <SelectorCard label="CSS Selector" value={selectedElement.cssPath} />
                <SelectorCard label="XPath (Short)" value={selectedElement.xpathShort} description="Simplified XPath using attributes" />
                <SelectorCard label="XPath (Full)" value={selectedElement.xpath} />
                <SelectorCard label="Cypress" value={selectedElement.cypress} />
              </section>

              {/* Attributes Table */}
              <section>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Attributes</h3>
                <div className="bg-slate-900 rounded border border-slate-800 p-2 space-y-1">
                  {Object.entries(selectedElement.attributes).length > 0 ? (
                    Object.entries(selectedElement.attributes).map(([key, val]) => (
                      <div key={key} className="grid grid-cols-[100px_1fr] gap-2 text-xs">
                        <span className="text-slate-500 font-mono text-right truncate" title={key}>{key}:</span>
                        <span className="text-slate-300 font-mono break-all">{val}</span>
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-slate-600 italic">No attributes found</span>
                  )}
                </div>
              </section>

            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <PopupApp />
  </React.StrictMode>
);
