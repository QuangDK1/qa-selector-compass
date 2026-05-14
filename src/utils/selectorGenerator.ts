export interface GeneratedSelectors {
  id: string | null;
  className: string | null;
  tagName: string;
  cssPath: string;
  xpath: string;
  xpathShort: string;
  playwright: string;
  cypress: string;
  text: string | null;
  attributes: Record<string, string>;
}

/**
 * Escapes special characters for CSS selectors
 */
const escapeCSS = (str: string) => {
  return str.replace(/([!"#$%&'()*+,.\/:;<=>?@[\\\]^`{|}~])/g, '\\$1');
};

/**
 * Generates an XPath for an element
 */
const getXPath = (element: Element): string => {
  if (element.id !== '') {
    return `//*[@id="${element.id}"]`;
  }
  if (element === document.body) {
    return '/html/body';
  }

  let ix = 0;
  const siblings = element.parentNode?.childNodes;

  if (siblings) {
    for (let i = 0; i < siblings.length; i++) {
      const sibling = siblings[i] as Element;
      if (sibling === element) {
        const parentXPath = getXPath(element.parentNode as Element);
        const tag = element.tagName.toLowerCase();
        // Skip tbody in path for cleaner xpath
        if (tag === 'tbody' || tag === 'thead' || tag === 'tfoot') {
          return parentXPath;
        }
        return parentXPath + '/' + tag + '[' + (ix + 1) + ']';
      }
      if (sibling.nodeType === 1 && sibling.tagName === element.tagName) {
        ix++;
      }
    }
  }
  return '';
};

/**
 * Generates a stable XPath using attributes
 */
const getStableXPath = (el: Element): string => {
  const tag = el.tagName.toLowerCase();
  const text = el.textContent?.trim();

  // For table cells, use shortest format with row/column indices
  if (tag === 'td' || tag === 'th') {
    const table = el.closest('table[id]');
    if (table) {
      const tableId = table.getAttribute('id');
      const row = el.closest('tr');
      if (row && tableId) {
        // Get row index
        const tbody = row.parentElement;
        const rows = Array.from(tbody?.children || []).filter(r => r.tagName === 'TR');
        const rowIndex = rows.indexOf(row) + 1;
        
        // Get cell index
        const cells = Array.from(row.children).filter(c => c.tagName === 'TD' || c.tagName === 'TH');
        const cellIndex = cells.indexOf(el) + 1;
        
        if (rowIndex > 0 && cellIndex > 0) {
          return `//*[@id="${tableId}"]//tr[${rowIndex}]/${tag}[${cellIndex}]`;
        }
      }
    }
  }

  const tid = el.getAttribute('data-testid');
  if (tid) return `//${tag}[@data-testid="${tid}"]`;

  const aria = el.getAttribute('aria-label');
  if (aria) return `//${tag}[@aria-label="${aria}"]`;

  const name = el.getAttribute('name');
  if (name) return `//${tag}[@name="${name}"]`;

  if (text && text.length < 60) {
    const safe = text.replace(/["']/g, '');
    return `//${tag}[contains(normalize-space(.),"${safe}")]`;
  }

  return getXPath(el);
};
/**
 * Generates a full CSS path
 */
const getCSSPath = (el: Element): string => {
  if (!(el instanceof Element)) return '';
  const path: string[] = [];
  while (el.nodeType === Node.ELEMENT_NODE) {
    let selector = el.nodeName.toLowerCase();
    if (el.id) {
      selector += '#' + escapeCSS(el.id);
      path.unshift(selector);
      break;
    } else {
      let sib: Element | null = el;
      let nth = 1;
      while ((sib = sib.previousElementSibling)) {
        if (sib.nodeName.toLowerCase() === selector) nth++;
      }
      if (nth != 1) selector += `:nth-of-type(${nth})`;
    }
    path.unshift(selector);
    el = el.parentNode as Element;
  }
  return path.join(' > ');
};

/**
 * Main function to process a DOM element and return all selector types
 */
export const generateSelectors = (el: HTMLElement): GeneratedSelectors => {
  const tagName = el.tagName.toLowerCase();
  const id = el.id ? `#${el.id}` : null;
  
  // Clean class name (remove dynamic classes if possible, here we just take all)
  const classList = Array.from(el.classList).filter(c => !c.match(/^[0-9]/)); // filter out likely dynamic generic classes starting with numbers
  const className = classList.length > 0 ? `.${classList.join('.')}` : null;

  // Attributes
  const attributes: Record<string, string> = {};
  Array.from(el.attributes).forEach(attr => {
    attributes[attr.name] = attr.value;
  });

  // Text content (truncated)
  const rawText = el.textContent?.trim() || null;
  const text = rawText && rawText.length > 20 ? rawText.substring(0, 20) + '...' : rawText;

  // XPath
  const xpath = getXPath(el);
  const xpathShort = getStableXPath(el);

  // CSS Path
  const cssPath = getCSSPath(el);

  // Playwright suggestions
  const tid = attributes['data-testid'];
  const aria = attributes['aria-label'];
  const role = attributes['role'];
  const placeholder = attributes['placeholder'];
  const href = attributes['href'];
  
  let playwright = '';
  if (tid) {
    playwright = `page.getByTestId('${tid}')`;
  } else if (aria) {
    playwright = `page.getByLabel('${aria}')`;
  } else if (role && rawText) {
    playwright = `page.getByRole('${role}', { name: '${rawText}' })`;
  } else if (placeholder) {
    playwright = `page.getByPlaceholder('${placeholder}')`;
  } else if (rawText) {
    playwright = `page.getByText('${rawText}')`;
  } else if (href) {
    playwright = `page.locator('${tagName}[href="${href}"]')`;
  } else {
    playwright = `page.locator('${cssPath}')`;
  }

  // Cypress suggestions
  let cypress = '';
  if (tid) {
    cypress = `cy.get('[data-testid="${tid}"]')`;
  } else if (aria) {
    cypress = `cy.get('[aria-label="${aria}"]')`;
  } else if (attributes['name']) {
    cypress = `cy.get('[name="${attributes['name']}"]')`;
  } else if (rawText) {
    cypress = `cy.contains('${tagName}', '${rawText}')`;
  } else {
    cypress = `cy.get('${cssPath}')`;
  }

  return {
    id,
    className,
    tagName,
    cssPath,
    xpath,
    xpathShort,
    playwright,
    cypress,
    text,
    attributes
  };
};