import React, { useState, useEffect } from 'react';
import { Target, RefreshCw, AlertCircle, Play, Code } from 'lucide-react';
import { SelectorCard } from './components/SelectorCard.tsx';
import { GeneratedSelectors, generateSelectors } from './utils/selectorGenerator.ts';


// Mock data for Web Preview (when chrome.devtools is undefined)
const MOCK_DATA: GeneratedSelectors = {
  id: '#login-button',
  className: '.btn.btn-primary',
  tagName: 'button',
  cssPath: 'div#app > form > button#login-button',
  xpath: '//*[@id="login-button"]',
  xpathShort: '//button[@id="login-button"]',
  playwright: "page.getByRole('button', { name: 'Log In' })",
  cypress: "cy.get('#login-button')",
  text: 'Log In',
  attributes: { type: 'submit', 'data-testid': 'login-submit' }
};

const App: React.FC = () => {
  const [isInspecting, setIsInspecting] = useState(false);
  const [selectedElement, setSelectedElement] = useState<GeneratedSelectors | null>(null);
  const [isExtensionContext, setIsExtensionContext] = useState(false);
  const [port, setPort] = useState<chrome.runtime.Port | null>(null);

  useEffect(() => {
    // Detect if running as extension
    const isExt = typeof chrome !== 'undefined' && !!chrome.devtools;
    console.log("[Panel] Is extension context:", isExt);
    setIsExtensionContext(isExt);

    if (isExt) {
      // Connect to background script
      const tabId = chrome.devtools.inspectedWindow.tabId;
      console.log("[Panel] Connecting to background for tab:", tabId);
      const devtoolsPort = chrome.runtime.connect({ name: "devtools" });
      devtoolsPort.postMessage({ type: "INIT", tabId });
      console.log("[Panel] Sent INIT message");
      setPort(devtoolsPort);
      
      // Listener for messages from background/content script
      const listener = (message: any) => {
        console.log("[Panel] Received message:", message);
        if (message.type === 'ELEMENT_SELECTED') {
          console.log("[Panel] Element selected:", message.payload);
          setSelectedElement(message.payload);
          setIsInspecting(false); // Auto-stop inspection on select
        }
      };
      devtoolsPort.onMessage.addListener(listener);
      
      return () => {
        devtoolsPort.disconnect();
      };
    } else {
      // Web Preview Listener
      const webListener = (event: MessageEvent) => {
        if (event.data.type === 'QA_COMPASS_SELECTED') {
          setSelectedElement(event.data.payload);
          setIsInspecting(false);
        }
      };
      window.addEventListener('message', webListener);
      return () => window.removeEventListener('message', webListener);
    }
  }, []);

  const injectContentScript = () => {
    if (isExtensionContext && port) {
      const tabId = chrome.devtools.inspectedWindow.tabId;
      console.log("[Panel] Sending START_PICK for tab:", tabId);
      port.postMessage({ 
        type: "START_PICK",
        tabId: tabId
      });
      setIsInspecting(!isInspecting);
    } else {
      // Web Demo: Mock the behavior
      // We toggle a mock inspector on the preview window itself
      window.postMessage({ type: 'TOGGLE_INSPECTOR', active: !isInspecting }, '*');
      
      // If we are just mocking the data for display purposes because we can't inspect the iframe efficiently in preview:
      if (!isInspecting && !selectedElement) {
         // Simulating a delay then finding an element (Self-reflection for demo)
         setTimeout(() => {
            // In a real web preview, we actually want to run the content_script logic logic locally
            // We imported generateSelectors, so we can use it on the document.body
            // But for ease of demo:
            if (!selectedElement) setSelectedElement(MOCK_DATA);
         }, 500);
      }
      setIsInspecting(!isInspecting);
    }
  };

  const handleReset = () => {
    setSelectedElement(null);
    setIsInspecting(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-purple-500 selection:text-white flex flex-col">
      {/* Header */}
      <header className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between sticky top-0 z-10 shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-indigo-600 rounded flex items-center justify-center">
             <Target size={14} className="text-white" />
          </div>
          <h1 className="font-bold text-sm tracking-tight text-slate-100">QA Compass</h1>
        </div>
        <div className="flex gap-2">
           <button 
             onClick={injectContentScript}
             className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded transition-all ${
               isInspecting 
                 ? 'bg-red-500/10 text-red-400 border border-red-500/50 animate-pulse' 
                 : 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-900/20'
             }`}
           >
             <Target size={14} />
             {isInspecting ? 'Cancel Pick' : 'Pick Element'}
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

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4">
        {!selectedElement ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center mt-10">
            <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center mb-4 border border-slate-800">
               <Target size={32} className="opacity-20" />
            </div>
            <p className="text-sm font-medium text-slate-400 mb-1">No Element Selected</p>
            <p className="text-xs max-w-[200px]">Click the "Pick Element" button above and hover over the page to select an element.</p>
            
            {!isExtensionContext && (
               <div className="mt-8 p-3 bg-amber-900/20 border border-amber-900/50 rounded text-amber-500 text-xs flex gap-2 items-start text-left max-w-xs">
                 <AlertCircle size={16} className="shrink-0 mt-0.5" />
                 <div>
                   <span className="font-bold block mb-1">Demo Mode</span>
                   This is a web preview. To use this effectively, build it as a Chrome Extension.
                 </div>
               </div>
            )}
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

export default App;