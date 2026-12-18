'use strict';

const REGISTRY_URL = './website-assets/registry.json';
const REQUEST_KEY = 'kynestra-research-request-v1';
const INQUIRY_EMAIL = 'kynestrabio@gmail.com';
const ACKNOWLEDGMENT_VERSION = 'RUO-2026-12-17-v1';
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
let registryPromise;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function link(href, className, text) {
  const node = el('a', className, text);
  node.href = href;
  return node;
}

function usesCatalogCode(product) {
  return /^KYN-(?:3R|2T)-\d+$/.test(product.id);
}

function publicName(product) {
  return usesCatalogCode(product) ? product.id : `${product.name} ${product.strength}`;
}

function categoryFor(product) {
  if (/^KYN-(?:3R|2T|EL)-/.test(product.id)) return 'metabolic';
  if (/^KYN-(?:KLOW|WV)-/.test(product.id)) return 'blends';
  if (/^KYN-(?:MC|ND)-/.test(product.id)) return 'cellular';
  if (/^KYN-(?:TM|CT)-/.test(product.id)) return 'bioregulators';
  return 'peptides';
}

function categoryLabel(category) {
  return {
    metabolic: 'Metabolic research',
    blends: 'Research blends',
    cellular: 'Cellular research',
    bioregulators: 'Bioregulators',
    peptides: 'Peptide research'
  }[category] || 'Research materials';
}

function documentationStatus(product) {
  if (product.inventoryLotMatched) return { key: 'matched', label: 'Current inventory lot matched' };
  if (product.status === 'website_label_saved_commercial_coa_required') {
    return { key: 'limited', label: 'Limited documentation — review details' };
  }
  if (product.coaUrl) return { key: 'source', label: 'Supplied report — lot match pending' };
  return { key: 'missing', label: 'Documentation not available' };
}

function isRequestable(product) {
  return Boolean(product && product.catalogVisible === true && product.websitePublished === true && product.available === true);
}

function availabilityStatus(product) {
  if (isRequestable(product)) return { key: 'available', label: 'Available' };
  return { key: 'inquiry', label: 'Availability by review' };
}

async function getRegistry() {
  if (!registryPromise) {
    registryPromise = fetch(REGISTRY_URL, { cache: 'no-cache' }).then(response => {
      if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
      return response.json();
    });
  }
  return registryPromise;
}

function getRequest() {
  try {
    const parsed = JSON.parse(localStorage.getItem(REQUEST_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter(item => item && item.id && Number(item.quantity) > 0) : [];
  } catch {
    return [];
  }
}

function saveRequest(items) {
  localStorage.setItem(REQUEST_KEY, JSON.stringify(items));
  updateRequestCounts();
  window.dispatchEvent(new CustomEvent('kynestra:request-updated'));
}

function addToRequest(productId, quantity = 1) {
  const items = getRequest();
  const existing = items.find(item => item.id === productId);
  if (existing) existing.quantity = Math.min(100, Number(existing.quantity) + Number(quantity));
  else items.push({ id: productId, quantity: Math.max(1, Math.min(100, Number(quantity) || 1)) });
  saveRequest(items);
}

function requestCount() {
  return getRequest().reduce((sum, item) => sum + Number(item.quantity), 0);
}

function updateRequestCounts() {
  const count = requestCount();
  document.querySelectorAll('[data-request-count]').forEach(node => {
    node.textContent = String(count);
    node.hidden = count === 0;
  });
}

function injectShell() {
  const page = document.body.dataset.page || '';
  const header = document.querySelector('[data-site-header]');
  if (header) {
    header.innerHTML = `
      <header class="site-header">
        <div class="wrap nav">
          <a class="brand" href="./index.html" aria-label="Kynestra Biosciences home">
            <span class="monogram">K</span><span>KYNESTRA<small>BIOSCIENCES</small></span>
          </a>
          <button class="menu-button" type="button" aria-expanded="false" aria-controls="main-nav">Menu</button>
          <nav id="main-nav" aria-label="Main">
            <a href="./catalog.html" ${page === 'catalog' ? 'aria-current="page"' : ''}>Catalog</a>
            <a href="./coa.html" ${page === 'coa' ? 'aria-current="page"' : ''}>Documentation</a>
            <a href="./quality.html" ${page === 'quality' ? 'aria-current="page"' : ''}>Quality</a>
            <a href="./faq.html" ${page === 'faq' ? 'aria-current="page"' : ''}>FAQ</a>
            <a href="./contact.html" ${page === 'contact' ? 'aria-current="page"' : ''}>Contact</a>
          </nav>
          <a class="request-link" href="./request.html" ${page === 'request' ? 'aria-current="page"' : ''}>Request <span data-request-count hidden>0</span></a>
        </div>
      </header>`;
    const menu = header.querySelector('.menu-button');
    const nav = header.querySelector('#main-nav');
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') === 'true';
      menu.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
  }

  const footer = document.querySelector('[data-site-footer]');
  if (footer) {
    footer.innerHTML = `
      <footer class="site-footer">
        <div class="wrap footer-grid">
          <div class="footer-brand"><span class="monogram">K</span><p>Kynestra Biosciences<br><small>Documentation-first research materials</small></p></div>
          <div><h2>Catalog</h2><a href="./catalog.html">Research catalog</a><a href="./coa.html">COA library</a><a href="./request.html">Research request</a></div>
          <div><h2>Company</h2><a href="./about.html">About Kynestra</a><a href="./quality.html">Quality & documentation</a><a href="./contact.html">Contact</a></div>
          <div><h2>Help</h2><a href="./faq.html">FAQ</a><a href="./shipping-payment.html">Shipping & payment</a><a href="./returns.html">Returns & issues</a></div>
          <div><h2>Legal</h2><a href="./research-use.html">Research-use declaration</a><a href="./terms.html">Terms</a><a href="./privacy.html">Privacy</a></div>
        </div>
        <div class="wrap footer-bottom">
          <span>© <span data-year></span> Kynestra Biosciences</span>
          <span>For research use only. Not for human or veterinary use.</span>
        </div>
      </footer>`;
  }
  document.querySelectorAll('[data-year]').forEach(node => { node.textContent = String(new Date().getFullYear()); });
  updateRequestCounts();
}

function buildVial(product) {
  const label = link(`./product.html?id=${encodeURIComponent(product.id)}`, 'label-link', '');
  label.setAttribute('aria-label', `View details for ${publicName(product)}`);
  const view = el('div', 'package-view');
  const photo = el('img', 'package-photo');
  photo.src = './website-assets/packaging/silver-vial.webp';
  photo.alt = '';
  photo.width = 900;
  photo.height = 600;
  photo.loading = 'lazy';
  photo.decoding = 'async';
  view.append(photo);

  const face = el('div', 'vial-face');
  face.setAttribute('aria-hidden', 'true');
  const artwork = el('img', 'label-art');
  artwork.src = `${product.labelSvg}?v=20261213-visible-labels`;
  artwork.alt = '';
  artwork.loading = 'lazy';
  artwork.decoding = 'async';
  face.append(artwork);
  view.append(face);
  label.append(view);
  return label;
}

function productCard(product, options = {}) {
  const card = el('article', 'item');
  const art = el('div', 'art');
  art.append(buildVial(product));
  const details = el('div', 'details');
  const meta = el('p', 'card-meta', categoryLabel(categoryFor(product)));
  const header = el('div', 'product-header');
  const title = el('h3');
  title.append(link(`./product.html?id=${encodeURIComponent(product.id)}`, '', publicName(product)));
  const price = el('p', 'price', Number.isFinite(product.priceUsd) ? `${product.priceLabel || 'Price'} ${money.format(product.priceUsd)}` : 'Price by request');
  header.append(title, price);
  const code = !usesCatalogCode(product) ? el('p', 'product-code', product.id) : null;
  const description = options.compact ? null : el('p', 'description', product.catalogDescription);
  const doc = documentationStatus(product);
  const statusRow = el('div', 'status-row');
  statusRow.append(el('span', `status ${doc.key}`, doc.label), el('span', 'availability', availabilityStatus(product).label));
  const actions = el('div', 'card-actions');
  const detail = link(`./product.html?id=${encodeURIComponent(product.id)}`, 'button ghost', 'View details');
  const add = el('button', 'button secondary', 'Add to request');
  add.type = 'button';
  add.addEventListener('click', () => {
    addToRequest(product.id);
    const original = add.textContent;
    add.textContent = 'Added';
    window.setTimeout(() => { add.textContent = original; }, 1200);
  });
  actions.append(detail);
  if (isRequestable(product)) actions.append(add);
  details.append(meta, header);
  if (code) details.append(code);
  if (description) details.append(description);
  details.append(statusRow, actions);
  card.append(art, details);
  return card;
}

async function renderFeatured() {
  const target = document.getElementById('featured-products');
  if (!target) return;
  try {
    const registry = await getRegistry();
    const visible = registry.products.filter(product => product.catalogVisible === true);
    const count = document.querySelector('[data-catalog-count]');
    if (count) count.textContent = String(visible.length);
    const preferred = ['KYN-KLOW-80', 'KYN-MC-40', 'KYN-KP-10', 'KYN-ND-1000'];
    const products = preferred.map(id => visible.find(product => product.id === id && isRequestable(product))).filter(Boolean);
    target.replaceChildren(...products.map(product => productCard(product, { compact: true })));
  } catch {
    target.append(el('p', 'catalog-error', 'Featured materials could not be loaded.'));
  }
}

async function renderCatalog() {
  const grid = document.getElementById('products');
  if (!grid) return;
  const status = document.getElementById('catalog-status');
  const search = document.getElementById('catalog-search');
  const category = document.getElementById('catalog-category');
  const documentation = document.getElementById('catalog-documentation');
  const sort = document.getElementById('catalog-sort');
  try {
    const registry = await getRegistry();
    const all = registry.products.filter(product => product.catalogVisible === true);
    const params = new URLSearchParams(location.search);
    if (params.get('category')) category.value = params.get('category');
    if (params.get('q')) search.value = params.get('q');

    const update = () => {
      const term = search.value.trim().toLowerCase();
      const cat = category.value;
      const docFilter = documentation.value;
      let products = all.filter(product => {
        const haystack = [product.id, product.name, product.strength, product.catalogDescription, product.coaLot, product.coaLab].filter(Boolean).join(' ').toLowerCase();
        return (!term || haystack.includes(term))
          && (!cat || categoryFor(product) === cat)
          && (!docFilter || documentationStatus(product).key === docFilter);
      });
      products.sort((a, b) => {
        if (sort.value === 'code') return a.id.localeCompare(b.id);
        if (sort.value === 'strength') return (parseFloat(a.strength) || 0) - (parseFloat(b.strength) || 0);
        return publicName(a).localeCompare(publicName(b));
      });
      grid.replaceChildren(...products.map(product => productCard(product)));
      status.textContent = `${products.length} of ${all.length} research records shown.`;
      const next = new URLSearchParams();
      if (search.value.trim()) next.set('q', search.value.trim());
      if (category.value) next.set('category', category.value);
      history.replaceState(null, '', `${location.pathname}${next.size ? `?${next}` : ''}`);
    };
    [search, category, documentation, sort].forEach(control => control.addEventListener(control === search ? 'input' : 'change', update));
    document.getElementById('clear-filters')?.addEventListener('click', () => {
      search.value = '';
      category.value = '';
      documentation.value = '';
      sort.value = 'name';
      update();
      search.focus();
    });
    update();
  } catch (error) {
    console.error(error);
    status.textContent = 'Catalog temporarily unavailable.';
    grid.append(el('p', 'catalog-error', 'The catalog could not be loaded. Please contact Kynestra for current information.'));
  }
}

function addDefinition(list, term, value, className = '') {
  if (!value) return;
  const wrapper = el('div', className);
  wrapper.append(el('dt', '', term), el('dd', '', value));
  list.append(wrapper);
}

async function renderProductPage() {
  const target = document.getElementById('product-detail');
  if (!target) return;
  try {
    const registry = await getRegistry();
    const id = new URLSearchParams(location.search).get('id');
    const product = registry.products.find(item => item.id === id && item.catalogVisible);
    if (!product) {
      target.append(el('div', 'empty-state', 'That catalog record was not found.'));
      return;
    }
    document.title = `${publicName(product)} | Kynestra Biosciences`;
    const media = el('div', 'product-media');
    media.append(buildVial(product));
    const content = el('div', 'product-content');
    content.append(el('p', 'eyebrow', categoryLabel(categoryFor(product))), el('h1', '', publicName(product)));
    if (!usesCatalogCode(product)) content.append(el('p', 'product-code prominent-code', product.id));
    content.append(el('p', 'product-lead', product.catalogDescription));

    const doc = documentationStatus(product);
    const badges = el('div', 'status-row detail-status');
    badges.append(el('span', `status ${doc.key}`, doc.label), el('span', 'availability', availabilityStatus(product).label));
    content.append(badges);

    const facts = el('dl', 'product-facts');
    addDefinition(facts, 'Catalog code', product.id);
    addDefinition(facts, 'Labeled strength', product.strength);
    addDefinition(facts, 'Format', 'Lyophilized research vial');
    addDefinition(facts, product.priceLabel || 'Price', Number.isFinite(product.priceUsd) ? money.format(product.priceUsd) : 'Provided after request review');
    addDefinition(facts, 'Availability', availabilityStatus(product).label);
    content.append(facts);

    const controls = el('div', 'product-request-controls');
    const quantityLabel = el('label', '', 'Requested quantity');
    quantityLabel.htmlFor = 'product-quantity';
    const quantity = el('input');
    quantity.id = 'product-quantity';
    quantity.type = 'number';
    quantity.min = '1';
    quantity.max = '100';
    quantity.value = '1';
    const add = el('button', 'button', 'Add to research request');
    add.type = 'button';
    add.addEventListener('click', () => {
      addToRequest(product.id, quantity.value);
      add.textContent = 'Added to request';
      window.setTimeout(() => { add.textContent = 'Add to research request'; }, 1400);
    });
    controls.append(quantityLabel, quantity, add);
    if (isRequestable(product)) {
      content.append(controls, el('p', 'fine-print', 'Adding an item does not reserve inventory or create a purchase. Kynestra reviews availability and documentation before providing payment instructions.'));
    } else {
      content.append(el('p', 'fine-print', 'This record is for documentation review only and is not currently available for requests.'));
    }
    target.append(media, content);

    const documentPanel = document.getElementById('product-documentation');
    const documentFacts = documentPanel.querySelector('dl');
    addDefinition(documentFacts, 'Documentation status', doc.label);
    addDefinition(documentFacts, 'Laboratory/source', product.coaLab);
    addDefinition(documentFacts, 'Lot or batch on report', product.coaLot || 'Not recorded');
    addDefinition(documentFacts, 'Report date', product.coaReported || 'Not recorded');
    addDefinition(documentFacts, 'Lookup/report code', product.coaLookupCode || product.coaSampleId || 'Not recorded');
    addDefinition(documentFacts, 'Reported result', product.coaResult || 'Review the supplied report');
    const coa = documentPanel.querySelector('[data-coa-link]');
    if (product.coaUrl) {
      coa.href = product.coaUrl;
      coa.target = '_blank';
      coa.rel = 'noopener noreferrer';
    } else coa.hidden = true;
    const notes = documentPanel.querySelector('[data-document-notes]');
    notes.textContent = product.notes || 'Documentation is displayed as supplied. Confirm the report details before relying on it.';
  } catch (error) {
    console.error(error);
    target.append(el('p', 'catalog-error', 'This catalog record could not be loaded.'));
  }
}

async function renderCoaLibrary() {
  const tableBody = document.querySelector('#coa-table tbody');
  if (!tableBody) return;
  const search = document.getElementById('coa-search');
  const lab = document.getElementById('coa-lab');
  const state = document.getElementById('coa-state');
  const count = document.getElementById('coa-count');
  try {
    const registry = await getRegistry();
    const all = registry.products.filter(product => product.catalogVisible && product.coaUrl);
    [...new Set(all.map(product => product.coaLab).filter(Boolean))].sort().forEach(name => {
      const option = el('option', '', name);
      option.value = name;
      lab.append(option);
    });
    const update = () => {
      const term = search.value.trim().toLowerCase();
      const products = all.filter(product => {
        const haystack = [product.id, product.name, product.strength, product.coaLot, product.coaLookupCode, product.coaSampleId, product.coaLab].filter(Boolean).join(' ').toLowerCase();
        return (!term || haystack.includes(term))
          && (!lab.value || product.coaLab === lab.value)
          && (!state.value || documentationStatus(product).key === state.value);
      });
      tableBody.replaceChildren(...products.map(product => {
        const row = document.createElement('tr');
        const productCell = document.createElement('td');
        productCell.append(link(`./product.html?id=${encodeURIComponent(product.id)}`, '', publicName(product)), el('small', '', product.id));
        const status = documentationStatus(product);
        const action = document.createElement('td');
        const coa = link(product.coaUrl, 'table-link', 'Open report');
        coa.target = '_blank';
        coa.rel = 'noopener noreferrer';
        action.append(coa);
        [productCell, el('td', '', product.coaLot || 'Not recorded'), el('td', '', product.coaLab || 'Source supplied'), el('td', '', product.coaReported || 'Not recorded'), el('td', '', status.label), action].forEach(cell => row.append(cell));
        return row;
      }));
      count.textContent = `${products.length} documentation records shown.`;
    };
    [search, lab, state].forEach(control => control.addEventListener(control === search ? 'input' : 'change', update));
    update();
  } catch (error) {
    console.error(error);
    count.textContent = 'Documentation library temporarily unavailable.';
  }
}

async function renderRequest() {
  const target = document.getElementById('request-items');
  if (!target) return;
  const empty = document.getElementById('request-empty');
  const submit = document.querySelector('#research-request button[type="submit"]');
  const render = async () => {
    const registry = await getRegistry();
    const items = getRequest();
    target.textContent = '';
    const rows = items.map(item => ({ ...item, product: registry.products.find(product => product.id === item.id) })).filter(item => isRequestable(item.product));
    if (rows.length !== items.length) {
      saveRequest(rows.map(({ id, quantity }) => ({ id, quantity })));
      return;
    }
    empty.hidden = rows.length > 0;
    submit.disabled = rows.length === 0;
    rows.forEach(item => {
      const row = el('article', 'request-item');
      const info = el('div');
      info.append(el('h3', '', publicName(item.product)), el('p', 'product-code', item.product.id));
      const quantityLabel = el('label', '', 'Quantity');
      const quantity = el('input');
      quantity.type = 'number';
      quantity.min = '1';
      quantity.max = '100';
      quantity.value = String(item.quantity);
      quantity.setAttribute('aria-label', `Quantity for ${publicName(item.product)}`);
      quantity.addEventListener('change', () => {
        const next = getRequest();
        const found = next.find(entry => entry.id === item.id);
        if (found) found.quantity = Math.max(1, Math.min(100, Number(quantity.value) || 1));
        saveRequest(next);
      });
      const remove = el('button', 'text-button', 'Remove');
      remove.type = 'button';
      remove.addEventListener('click', () => saveRequest(getRequest().filter(entry => entry.id !== item.id)));
      const controls = el('div', 'request-item-controls');
      controls.append(quantityLabel, quantity, remove);
      row.append(info, controls);
      target.append(row);
    });
  };
  window.addEventListener('kynestra:request-updated', render);
  await render();
}

function mailFallback(subject, lines) {
  location.href = `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

async function postInquiry(payload, status, button) {
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const response = await fetch('./api/inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error(`Submission failed (${response.status})`);
    status.textContent = 'Your request was sent. Kynestra will follow up by email.';
    return true;
  } catch (error) {
    console.error(error);
    if (payload.type === 'research-request') {
      status.textContent = 'The request could not be recorded. Please try again later. No request has been approved.';
      return false;
    }
    status.textContent = 'Online delivery is not configured. Opening a prepared email instead.';
    return false;
  } finally {
    button.disabled = false;
  }
}

function setupForms() {
  document.querySelectorAll('form[data-kynestra-form]').forEach(form => {
    form.dataset.startedAt = String(Date.now());
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = new FormData(form);
      const status = form.querySelector('.form-status');
      const button = form.querySelector('button[type="submit"]');
      const payload = {
        type: form.dataset.kynestraForm,
        name: String(data.get('name') || '').trim(),
        email: String(data.get('email') || '').trim(),
        organization: String(data.get('organization') || '').trim(),
        researchType: String(data.get('researchType') || '').trim(),
        shippingState: String(data.get('shippingState') || '').trim(),
        subject: String(data.get('subject') || '').trim(),
        message: String(data.get('message') || '').trim(),
        company_website: String(data.get('company_website') || ''),
        startedAt: Number(form.dataset.startedAt),
        declaration: data.get('declaration') === 'on',
        ageConfirmed: data.get('ageConfirmed') === 'on',
        acknowledgedName: String(data.get('acknowledgedName') || '').trim(),
        acknowledgmentVersion: form.dataset.kynestraForm === 'research-request' ? ACKNOWLEDGMENT_VERSION : '',
        items: form.dataset.kynestraForm === 'research-request' ? getRequest() : []
      };
      if (payload.type === 'research-request') {
        const normalizeName = value => value.trim().replace(/\s+/g, ' ').toLowerCase();
        if (!payload.ageConfirmed || !payload.declaration || !payload.acknowledgedName || normalizeName(payload.acknowledgedName) !== normalizeName(payload.name)) {
          status.textContent = 'Confirm age and research use, and type the same full name entered above.';
          return;
        }
        try {
          const registry = await getRegistry();
          const validItems = payload.items.filter(item => isRequestable(registry.products.find(product => product.id === item.id)));
          if (!validItems.length || validItems.length !== payload.items.length) {
            saveRequest(validItems);
            status.textContent = 'Unavailable records have been removed. Please review your request before submitting again.';
            return;
          }
        } catch {
          status.textContent = 'Unable to check current records. Please try again later.';
          return;
        }
      }
      const sent = await postInquiry(payload, status, button);
      if (sent) {
        if (payload.type === 'research-request') saveRequest([]);
        form.reset();
        form.dataset.startedAt = String(Date.now());
        return;
      }
      if (payload.type === 'research-request') return; // Do not bypass server-side acknowledgment recording.
      const lines = [
        `Name: ${payload.name}`,
        `Email: ${payload.email}`,
        payload.organization ? `Organization: ${payload.organization}` : '',
        payload.researchType ? `Research classification: ${payload.researchType}` : '',
        payload.shippingState ? `Shipping state: ${payload.shippingState}` : '',
        payload.items.length ? `Requested items: ${payload.items.map(item => `${item.id} x ${item.quantity}`).join(', ')}` : '',
        '',
        payload.message
      ].filter(line => line !== '');
      mailFallback(payload.type === 'research-request' ? 'Kynestra research request' : `Kynestra inquiry: ${payload.subject || 'General'}`, lines);
    });
  });
}

function initPaymentInstructions() {
  const reference = document.getElementById('payment-reference');
  const acknowledgement = document.getElementById('payment-acknowledgement');
  const reveal = document.getElementById('reveal-payment');
  const panel = document.getElementById('zelle-payment-panel');
  if (!reference || !acknowledgement || !reveal || !panel) return;

  const displayReference = document.getElementById('confirmed-payment-reference');
  const displayReferenceCopy = document.getElementById('confirmed-payment-reference-copy');
  const printButton = document.getElementById('print-payment');
  const normalizedReference = () => reference.value.trim().replace(/\s+/g, ' ');
  const refresh = () => { reveal.disabled = !(acknowledgement.checked && normalizedReference().length >= 4); };

  reference.addEventListener('input', refresh);
  acknowledgement.addEventListener('change', refresh);
  reveal.addEventListener('click', () => {
    const value = normalizedReference();
    if (!acknowledgement.checked || value.length < 4) return;
    displayReference.textContent = value;
    displayReferenceCopy.textContent = value;
    panel.hidden = false;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  printButton?.addEventListener('click', () => window.print());
  refresh();
}

injectShell();
renderFeatured();
renderCatalog();
renderProductPage();
renderCoaLibrary();
renderRequest();
setupForms();
initPaymentInstructions();
