import { generateSelectors } from './utils/selectorGenerator.ts';


// Use a unique namespace to avoid polluting global scope
(function() {
  console.log("[Content Script] Loading...");
  if ((window as any).__QA_COMPASS_INSTALLED__) {
    console.log("[Content Script] Already installed");
    return;
  }
  (window as any).__QA_COMPASS_INSTALLED__ = true;
  console.log("[Content Script] Installed");

  let highlightOverlay: HTMLElement | null = null;
  let tooltipOverlay: HTMLElement | null = null;
  let selectorPanel: HTMLElement | null = null;
  let persistentPanel: HTMLElement | null = null;
  let isInspecting = false;
  let usePersistentPanel = false;
  let isFullScreen = false;
  let normalSize = { width: '420px', height: 'calc(100vh - 40px)', top: '20px', right: '20px' };

  function createOverlay() {
    if (!highlightOverlay) {
      highlightOverlay = document.createElement('div');
      highlightOverlay.style.position = 'absolute';
      highlightOverlay.style.pointerEvents = 'none'; // Click through
      highlightOverlay.style.background = 'rgba(147, 51, 234, 0.2)'; // Purple tint
      highlightOverlay.style.border = '2px solid #9333ea';
      highlightOverlay.style.zIndex = '999999';
      highlightOverlay.style.transition = 'all 0.1s ease';
      document.body.appendChild(highlightOverlay);
    }
    
    if (!tooltipOverlay) {
      tooltipOverlay = document.createElement('div');
      tooltipOverlay.style.position = 'absolute';
      tooltipOverlay.style.pointerEvents = 'none';
      tooltipOverlay.style.background = '#1e293b';
      tooltipOverlay.style.color = '#e2e8f0';
      tooltipOverlay.style.padding = '8px 12px';
      tooltipOverlay.style.borderRadius = '6px';
      tooltipOverlay.style.fontSize = '12px';
      tooltipOverlay.style.fontFamily = 'monospace';
      tooltipOverlay.style.zIndex = '1000000';
      tooltipOverlay.style.maxWidth = '400px';
      tooltipOverlay.style.wordBreak = 'break-all';
      tooltipOverlay.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.3)';
      tooltipOverlay.style.border = '1px solid #9333ea';
      document.body.appendChild(tooltipOverlay);
    }
  }

  function removeOverlay() {
    if (highlightOverlay) {
      highlightOverlay.remove();
      highlightOverlay = null;
    }
    if (tooltipOverlay) {
      tooltipOverlay.remove();
      tooltipOverlay = null;
    }
    if (selectorPanel) {
      selectorPanel.remove();
      selectorPanel = null;
    }
  }

  function createPersistentPanel() {
    if (persistentPanel) return;
    
    persistentPanel = document.createElement('div');
    persistentPanel.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      width: 420px;
      height: calc(100vh - 40px);
      background: linear-gradient(135deg, #7c3aed, #4f46e5);
      border-radius: 18px;
      box-shadow: 0 25px 60px rgba(0,0,0,.6);
      z-index: 2147483647;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    `;

    // Header (draggable)
    const header = document.createElement('div');
    header.style.padding = '12px 16px';
    header.style.background = 'linear-gradient(135deg, #9333ea 0%, #7c3aed 100%)';
    header.style.color = 'white';
    header.style.fontWeight = 'bold';
    header.style.cursor = 'move';
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.style.flexShrink = '0';
    header.style.userSelect = 'none';
    
    // Title
    const title = document.createElement('span');
    title.textContent = 'QA Selector Compass';
    header.appendChild(title);

    // Button container
    const buttonContainer = document.createElement('div');
    buttonContainer.style.display = 'flex';
    buttonContainer.style.gap = '8px';
    buttonContainer.style.alignItems = 'center';

    // Pick button
    const pickBtn = document.createElement('button');
    pickBtn.innerHTML = '🎯 Pick';
    pickBtn.style.background = 'rgba(255, 255, 255, 0.2)';
    pickBtn.style.border = '1px solid rgba(255, 255, 255, 0.3)';
    pickBtn.style.color = 'white';
    pickBtn.style.fontSize = '12px';
    pickBtn.style.cursor = 'pointer';
    pickBtn.style.padding = '4px 12px';
    pickBtn.style.borderRadius = '6px';
    pickBtn.style.fontWeight = '600';
    pickBtn.style.transition = 'all 0.2s';
    pickBtn.style.pointerEvents = 'auto';
    pickBtn.onmouseover = () => {
      pickBtn.style.background = 'rgba(255, 255, 255, 0.3)';
    };
    pickBtn.onmouseout = () => {
      if (isInspecting) {
        pickBtn.style.background = '#ef4444';
      } else {
        pickBtn.style.background = 'rgba(255, 255, 255, 0.2)';
      }
    };
    pickBtn.onclick = (e) => {
      e.stopPropagation();
      if (isInspecting) {
        stopInspecting();
        pickBtn.innerHTML = '🎯 Pick';
        pickBtn.style.background = 'rgba(255, 255, 255, 0.2)';
        pickBtn.style.border = '1px solid rgba(255, 255, 255, 0.3)';
      } else {
        startInspecting();
        pickBtn.innerHTML = '⏹ Stop';
        pickBtn.style.background = '#ef4444';
        pickBtn.style.border = '1px solid #dc2626';
      }
    };
    buttonContainer.appendChild(pickBtn);
    
    // Fullscreen toggle button
    const fullscreenBtn = document.createElement('button');
    fullscreenBtn.innerHTML = '⛶';
    fullscreenBtn.title = 'Toggle fullscreen';
    fullscreenBtn.style.background = 'rgba(255, 255, 255, 0.2)';
    fullscreenBtn.style.border = '1px solid rgba(255, 255, 255, 0.3)';
    fullscreenBtn.style.color = 'white';
    fullscreenBtn.style.fontSize = '16px';
    fullscreenBtn.style.cursor = 'pointer';
    fullscreenBtn.style.padding = '4px 10px';
    fullscreenBtn.style.borderRadius = '6px';
    fullscreenBtn.style.fontWeight = '600';
    fullscreenBtn.style.transition = 'all 0.2s';
    fullscreenBtn.style.pointerEvents = 'auto';
    fullscreenBtn.onclick = (e) => {
      e.stopPropagation();
      if (!persistentPanel) return;
      
      isFullScreen = !isFullScreen;
      if (isFullScreen) {
        // Save current position and size
        normalSize = {
          width: persistentPanel.style.width || '420px',
          height: persistentPanel.style.height || 'calc(100vh - 40px)',
          top: persistentPanel.style.top || '20px',
          right: persistentPanel.style.right || '20px'
        };
        // Go fullscreen
        persistentPanel.style.width = '100vw';
        persistentPanel.style.height = '100vh';
        persistentPanel.style.top = '0';
        persistentPanel.style.left = '0';
        persistentPanel.style.right = 'auto';
        persistentPanel.style.bottom = 'auto';
        persistentPanel.style.borderRadius = '0';
        fullscreenBtn.innerHTML = '⛶';
        fullscreenBtn.title = 'Exit fullscreen';
      } else {
        // Restore normal size
        persistentPanel.style.width = normalSize.width;
        persistentPanel.style.height = normalSize.height;
        persistentPanel.style.top = normalSize.top;
        persistentPanel.style.left = 'auto';
        persistentPanel.style.right = normalSize.right;
        persistentPanel.style.bottom = 'auto';
        persistentPanel.style.borderRadius = '18px';
        fullscreenBtn.innerHTML = '⛶';
        fullscreenBtn.title = 'Toggle fullscreen';
      }
    };
    buttonContainer.appendChild(fullscreenBtn);
    
    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '×';
    closeBtn.style.background = 'transparent';
    closeBtn.style.border = 'none';
    closeBtn.style.color = 'white';
    closeBtn.style.fontSize = '24px';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.padding = '0';
    closeBtn.style.width = '24px';
    closeBtn.style.height = '24px';
    closeBtn.style.lineHeight = '20px';
    closeBtn.style.pointerEvents = 'auto';
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      if (persistentPanel && document.body.contains(persistentPanel)) {
        document.body.removeChild(persistentPanel);
        persistentPanel = null;
        stopInspecting();
      }
    };
    buttonContainer.appendChild(closeBtn);
    
    header.appendChild(buttonContainer);

    // Content area
    const content = document.createElement('div');
    content.style.cssText = `
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      background: #f8fafc;
      padding: 12px;
      border-radius: 0;
    `;
    // Custom scrollbar
    const style = document.createElement('style');
    style.textContent = `
      .qa-compass-content::-webkit-scrollbar { width: 8px; }
      .qa-compass-content::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 8px; margin-bottom: 16px; }
      .qa-compass-content::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 8px; }
      .qa-compass-content::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
    `;
    document.head.appendChild(style);
    content.className = 'qa-compass-content';
    content.id = 'qa-compass-content-root';
    content.innerHTML = '<div style="color: #94a3b8; text-align: center; padding: 40px 20px; font-size: 14px;">Click <strong style="color: #9333ea;">🎯 Pick</strong> button and select an element</div>';
    
    // Resize handle
    const resizeHandle = document.createElement('div');
    resizeHandle.style.cssText = `
      position: absolute;
      bottom: 0;
      right: 0;
      width: 20px;
      height: 20px;
      cursor: nwse-resize;
      background: linear-gradient(135deg, transparent 0%, transparent 50%, #9333ea 50%, #9333ea 100%);
      border-radius: 0 0 16px 0;
      z-index: 10;
    `;
    resizeHandle.innerHTML = '<div style="position: absolute; bottom: 2px; right: 2px; width: 0; height: 0; border-style: solid; border-width: 0 0 8px 8px; border-color: transparent transparent #ffffff transparent;"></div>';
    
    persistentPanel.appendChild(header);
    persistentPanel.appendChild(content);
    persistentPanel.appendChild(resizeHandle);
    document.body.appendChild(persistentPanel);
    
    // Make draggable
    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;

    header.addEventListener('mousedown', (e: MouseEvent) => {
      if ((e.target as HTMLElement).tagName === 'BUTTON') return;
      isDragging = true;
      offsetX = e.clientX - persistentPanel!.getBoundingClientRect().left;
      offsetY = e.clientY - persistentPanel!.getBoundingClientRect().top;
      header.style.cursor = 'grabbing';
    });

    document.addEventListener('mousemove', (e: MouseEvent) => {
      if (!isDragging || !persistentPanel) return;
      const x = e.clientX - offsetX;
      const y = e.clientY - offsetY;
      persistentPanel.style.left = x + 'px';
      persistentPanel.style.top = y + 'px';
      persistentPanel.style.right = 'auto';
      persistentPanel.style.bottom = 'auto';
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
      header.style.cursor = 'move';
    });

    // Make resizable
    let isResizing = false;
    let startWidth = 0;
    let startHeight = 0;
    let startX = 0;
    let startY = 0;

    resizeHandle.addEventListener('mousedown', (e: MouseEvent) => {
      e.stopPropagation();
      isResizing = true;
      startWidth = persistentPanel!.offsetWidth;
      startHeight = persistentPanel!.offsetHeight;
      startX = e.clientX;
      startY = e.clientY;
      document.body.style.cursor = 'nwse-resize';
      document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', (e: MouseEvent) => {
      if (!isResizing || !persistentPanel) return;
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      const newWidth = Math.max(350, Math.min(800, startWidth + deltaX));
      const newHeight = Math.max(400, Math.min(window.innerHeight * 0.9, startHeight + deltaY));
      persistentPanel.style.width = newWidth + 'px';
      persistentPanel.style.maxHeight = newHeight + 'px';
    });

    document.addEventListener('mouseup', () => {
      if (isResizing) {
        isResizing = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    });
  }

  function updatePersistentPanel(selectors: any) {
    if (!persistentPanel) return;
    
    const content = document.getElementById('qa-compass-content-root') as HTMLElement;
    if (!content) return;

    const selectorTypes = [
      { label: 'Playwright', value: selectors.playwright, color: '#10b981' },
      { label: 'Cypress', value: selectors.cypress, color: '#f59e0b' },
      { label: 'CSS Selector', value: selectors.cssPath, color: '#06b6d4' },
      { label: 'XPath (Short)', value: selectors.xpathShort, color: '#9333ea' },
      { label: 'XPath (Full)', value: selectors.xpath, color: '#7c3aed' }
    ];

    const escapeHtml = (text: string) => {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    };

    let html = '<div style="margin-bottom: 12px; padding: 14px; background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border-radius: 10px; border-left: 4px solid #9333ea; box-shadow: 0 2px 8px rgba(147, 51, 234, 0.08);">';
    html += `<div style="font-weight: 700; color: #1e293b; font-size: 15px; margin-bottom: 4px;">Element: <span style="color: #9333ea;">&lt;${selectors.tagName || 'unknown'}&gt;</span></div>`;
    if (selectors.text) {
      const displayText = selectors.text.length > 60 ? selectors.text.substring(0, 60) + '...' : selectors.text;
      html += `<div style="color: #64748b; font-size: 12px; font-style: italic; word-wrap: break-word;">"${escapeHtml(displayText)}"</div>`;
    }
    html += '</div>';

    selectorTypes.forEach((selector, index) => {
      const selectorValue = selector.value ? escapeHtml(selector.value) : '<span style="color: #94a3b8; font-style: italic;">N/A</span>';
      html += `
        <div style="margin-bottom: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05); transition: all 0.2s;" onmouseover="this.style.boxShadow='0 4px 12px rgba(0, 0, 0, 0.08)'; this.style.background='#ffffff'" onmouseout="this.style.boxShadow='0 1px 3px rgba(0, 0, 0, 0.05)'; this.style.background='#f8fafc'">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; gap: 8px;">
            <span style="font-weight: 700; font-size: 11px; color: ${selector.color}; text-transform: uppercase; letter-spacing: 0.8px; white-space: nowrap;">${selector.label}</span>
            <button 
              class="copy-btn-persistent" 
              data-index="${index}"
              style="padding: 6px 16px; background: ${selector.color}; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 11px; font-weight: 600; transition: all 0.2s; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1); white-space: nowrap; flex-shrink: 0;"
              onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 8px rgba(0, 0, 0, 0.15)'" 
              onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 4px rgba(0, 0, 0, 0.1)'"
            >Copy</button>
          </div>
          <code style="display: block; padding: 12px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 11px; word-wrap: break-word; overflow-wrap: break-word; white-space: pre-wrap; color: #334155; line-height: 1.6; font-family: 'Consolas', 'Monaco', 'Courier New', monospace;">${selectorValue}</code>
        </div>
      `;
    });

    content.innerHTML = html;

    // Store selector values for copy functionality
    const copyButtons = content.querySelectorAll('.copy-btn-persistent');
    copyButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const index = parseInt(target.getAttribute('data-index') || '0');
        const value = selectorTypes[index].value;
        
        if (value && navigator.clipboard) {
          navigator.clipboard.writeText(value).then(() => {
            const originalText = target.textContent;
            target.textContent = '✓ Copied!';
            target.style.background = '#10b981';
            setTimeout(() => {
              target.textContent = originalText;
              target.style.background = selectorTypes[index].color;
            }, 2000);
          });
        }
      });
    });
  }

  function createSelectorPanel(selectors: any, targetElement: HTMLElement) {
    // Remove existing panel
    if (selectorPanel) {
      selectorPanel.remove();
    }

    selectorPanel = document.createElement('div');
    selectorPanel.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #1e293b;
      border: 2px solid #9333ea;
      border-radius: 12px;
      padding: 20px;
      z-index: 2147483647;
      min-width: 500px;
      max-width: 90vw;
      max-height: 80vh;
      overflow-y: auto;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.4);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #e2e8f0;
    `;

    const copyToClipboard = (text: string, button: HTMLElement) => {
      navigator.clipboard.writeText(text).then(() => {
        const originalHTML = button.innerHTML;
        button.innerHTML = '✓ Copied!';
        button.style.background = '#10b981';
        setTimeout(() => {
          button.innerHTML = originalHTML;
          button.style.background = '#9333ea';
        }, 1500);
      }).catch(err => {
        console.error('[Selector Panel] Failed to copy:', err);
        button.innerHTML = '✗ Failed';
        button.style.background = '#ef4444';
        setTimeout(() => {
          button.innerHTML = 'Copy';
          button.style.background = '#9333ea';
        }, 1500);
      });
    };

    const createSelectorRow = (label: string, value: string, description?: string) => {
      const escapedValue = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `
        <div style="margin-bottom: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <div>
              <span style="font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: #a78bfa;">${label}</span>
              ${description ? `<span style="font-size: 10px; color: #94a3b8; margin-left: 8px;">${description}</span>` : ''}
            </div>
          </div>
          <div style="display: flex; gap: 8px;">
            <div style="flex: 1; background: #0f172a; border: 1px solid #334155; border-radius: 6px; padding: 8px 12px; font-family: monospace; font-size: 12px; word-break: break-all; color: #cbd5e1;">
              ${escapedValue}
            </div>
            <button class="copy-btn" style="background: #9333ea; border: none; border-radius: 6px; padding: 8px 16px; color: white; cursor: pointer; font-size: 11px; font-weight: 600; white-space: nowrap; transition: all 0.2s;">
              Copy
            </button>
          </div>
        </div>
      `;
    };

    selectorPanel.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #334155;">
        <div>
          <h3 style="margin: 0 0 4px 0; font-size: 18px; font-weight: 700; color: #f1f5f9;">Element Selectors</h3>
          <p style="margin: 0; font-size: 12px; color: #94a3b8;">
            <span style="color: #a78bfa; font-family: monospace;">&lt;${selectors.tagName}&gt;</span>
            ${selectors.text ? ` "${selectors.text}"` : ''}
          </p>
        </div>
        <button id="close-panel" style="background: transparent; border: none; color: #94a3b8; cursor: pointer; font-size: 24px; line-height: 1; padding: 4px 8px; border-radius: 4px; transition: all 0.2s;">
          ×
        </button>
      </div>
      
      <div style="margin-bottom: 24px;">
        <div style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: #10b981; margin-bottom: 12px;">
          ▶ Playwright
        </div>
        ${createSelectorRow('Locator', selectors.playwright, 'Recommended')}
      </div>

      <div>
        <div style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: #60a5fa; margin-bottom: 12px;">
          ▶ General Selectors
        </div>
        ${createSelectorRow('XPath (Short)', selectors.xpathShort, 'Attribute-based')}
        ${createSelectorRow('XPath (Full)', selectors.xpath)}
        ${createSelectorRow('CSS Selector', selectors.cssPath)}
        ${createSelectorRow('Cypress', selectors.cypress)}
      </div>
    `;

    // Store selector values for copy buttons
    const selectorValues = [
      selectors.playwright,
      selectors.xpathShort,
      selectors.xpath,
      selectors.cssPath,
      selectors.cypress
    ];

    // Add event listeners for copy buttons
    const copyButtons = selectorPanel.querySelectorAll('.copy-btn');
    copyButtons.forEach((btn, index) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const button = e.target as HTMLElement;
        const value = selectorValues[index];
        if (value) {
          copyToClipboard(value, button);
        }
      });
      
      // Hover effect
      btn.addEventListener('mouseenter', () => {
        (btn as HTMLElement).style.background = '#7c3aed';
      });
      btn.addEventListener('mouseleave', () => {
        (btn as HTMLElement).style.background = '#9333ea';
      });
    });

    // Close button
    const closeBtn = selectorPanel.querySelector('#close-panel');
    closeBtn?.addEventListener('click', () => {
      if (selectorPanel) {
        selectorPanel.remove();
        selectorPanel = null;
      }
    });

    // Close on outside click
    selectorPanel.addEventListener('click', (e) => {
      if (e.target === selectorPanel) {
        selectorPanel?.remove();
        selectorPanel = null;
      }
    });

    document.body.appendChild(selectorPanel);
  }

  function handleMouseOver(e: MouseEvent) {
    if (!isInspecting) return;
    const target = e.target as HTMLElement;
    if (!target || target === highlightOverlay || target === tooltipOverlay) return;
    
    // Ignore persistent panel and its children
    if (persistentPanel && (target === persistentPanel || persistentPanel.contains(target))) return;

    createOverlay();
    
    if (highlightOverlay && tooltipOverlay) {
      const rect = target.getBoundingClientRect();
      highlightOverlay.style.top = `${window.scrollY + rect.top}px`;
      highlightOverlay.style.left = `${window.scrollX + rect.left}px`;
      highlightOverlay.style.width = `${rect.width}px`;
      highlightOverlay.style.height = `${rect.height}px`;
      
      // Generate xpath for tooltip
      const selectors = generateSelectors(target);
      const xpath = selectors.xpathShort || selectors.xpath;
      const tagInfo = `<${target.tagName.toLowerCase()}>`;
      
      tooltipOverlay.innerHTML = `<strong style="color: #a78bfa">${tagInfo}</strong><br/>${xpath}`;
      
      // Position tooltip above or below the element
      const tooltipHeight = 60; // approximate
      let tooltipTop = window.scrollY + rect.top - tooltipHeight - 8;
      
      // If tooltip would go off top of screen, show it below
      if (tooltipTop < window.scrollY) {
        tooltipTop = window.scrollY + rect.bottom + 8;
      }
      
      tooltipOverlay.style.top = `${tooltipTop}px`;
      tooltipOverlay.style.left = `${window.scrollX + rect.left}px`;
    }
  }

  function handleClick(e: MouseEvent) {
    if (!isInspecting) return;
    
    const target = e.target as HTMLElement;
    
    // Ignore persistent panel and its children
    if (persistentPanel && (target === persistentPanel || persistentPanel.contains(target))) return;
    
    console.log("[Content Script] Element clicked");
    e.preventDefault();
    e.stopPropagation();

    console.log("[Content Script] Target element:", target);
    
    // Generate selectors
    const selectors = generateSelectors(target);
    console.log("[Content Script] Generated selectors:", selectors);

    // Show selector panel based on mode
    if (usePersistentPanel) {
      updatePersistentPanel(selectors);
      // In persistent mode, always continue inspecting
    } else {
      createSelectorPanel(selectors, target);
      // Stop inspecting after selection in non-persistent mode
      stopInspecting();
    }

    // Also send to Extension Runtime for popup/devtools
    if (typeof chrome !== 'undefined' && chrome.runtime) {
        console.log("[Content Script] Sending message to background");
        chrome.runtime.sendMessage({
            type: 'ELEMENT_SELECTED',
            payload: selectors
        });
    } else {
        // Fallback for demo/web environment
        console.log("[Content Script] Mock Selector Generated:", selectors);
        window.postMessage({ type: 'QA_COMPASS_SELECTED', payload: selectors }, '*');
    }
  }

  function startInspecting() {
    console.log("[Content Script] Starting inspection");
    isInspecting = true;
    document.body.style.cursor = 'crosshair';
    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('click', handleClick, true);
    console.log("[Content Script] Inspection started - cursor should be crosshair");
  }

  function stopInspecting() {
    console.log("[Content Script] Stopping inspection");
    isInspecting = false;
    document.body.style.cursor = '';
    document.removeEventListener('mouseover', handleMouseOver, true);
    document.removeEventListener('click', handleClick, true);
    removeOverlay();
    console.log("[Content Script] Inspection stopped");
  }

  // Listen for messages from the DevTools panel
  // In a real extension, we might use chrome.runtime.onMessage, 
  // but since we might eval this script, we can also expose a global toggler.
  (window as any).__QA_COMPASS_TOGGLE__ = (active: boolean) => {
      if (active) startInspecting();
      else stopInspecting();
  };

  // Listen for messages from extension
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    console.log("[Content Script] Setting up message listener");
    chrome.runtime.onMessage.addListener((message) => {
      console.log("[Content Script] Received message:", message);
      if (message.type === 'START_INSPECTION') {
        console.log("[Content Script] Starting inspection via message");
        usePersistentPanel = message.persistentPanel || false;
        if (usePersistentPanel && !persistentPanel) {
          createPersistentPanel();
        }
        startInspecting();
      } else if (message.type === 'STOP_INSPECTION') {
        console.log("[Content Script] Stopping inspection via message");
        stopInspecting();
      }
    });
  }

  // Listen for internal web demo messages if strict extension messaging isn't available
  window.addEventListener('message', (event) => {
    if (event.data.type === 'TOGGLE_INSPECTOR') {
       if (event.data.active) startInspecting();
       else stopInspecting();
    }
  });

})();