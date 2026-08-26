/* ui/dom.js — thin helpers over the DOM. */

export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function need(selector, root = document) {
  const element = root.querySelector(selector);
  if (!element) throw new Error(`FlipX: required element "${selector}" is missing from the page.`);
  return element;
}

export function setText(selector, value) {
  const element = qs(selector);
  if (element) element.textContent = String(value);
}

export function setHtml(selector, html) {
  const element = qs(selector);
  if (element) element.innerHTML = html;
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

export function on(selector, type, handler) {
  const element = need(selector);
  element.addEventListener(type, handler);
}

export function delegate(containerSelector, type, matchSelector, handler) {
  const container = need(containerSelector);
  container.addEventListener(type, (event) => {
    const target = /** @type {HTMLElement} */ (event.target)?.closest?.(matchSelector);
    if (target && container.contains(target)) handler(target, event);
  });
}

export function announce(message) {
  const region = qs('#live');
  if (!region) return;
  region.textContent = '';
  region.textContent = message;
}

export function prefersReducedMotion() {
  return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}
