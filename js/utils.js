/**
 * utils.js
 * Small, generic helper functions shared across the app.
 * No dependencies on other modules.
 */

/**
 * Debounce a function so it only runs after `delay` ms
 * have passed since the last call. Used for the search
 * input and the autocomplete suggestions.
 */
function debounce(fn, delay = 350) {
  let timerId = null;
  return function debounced(...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * Escape a string before inserting it into innerHTML,
 * to avoid basic HTML/script injection from API data.
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

/**
 * Truncate text to a max length, breaking on a word boundary
 * and appending an ellipsis when text is cut short.
 */
function truncateText(text, maxLength = 220) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : maxLength)}…`;
}

/**
 * Pull just the year (YYYY) out of a Google Books
 * publishedDate value, which can be "YYYY", "YYYY-MM"
 * or "YYYY-MM-DD".
 */
function extractYear(publishedDate) {
  if (!publishedDate) return null;
  const match = String(publishedDate).match(/^\d{4}/);
  return match ? Number(match[0]) : null;
}

/**
 * Upgrade a Google Books thumbnail URL to https and ask
 * for a slightly larger zoom level when possible.
 */
function normalizeCoverUrl(imageLinks) {
  if (!imageLinks) return null;
  const url = imageLinks.thumbnail || imageLinks.smallThumbnail;
  if (!url) return null;
  return url.replace('http://', 'https://');
}

/**
 * Placeholder cover, used whenever the API doesn't return
 * a book cover image, encoded as an inline SVG data URI
 * so no external image request or asset file is required.
 */
function placeholderCoverDataUri() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="128" height="192" viewBox="0 0 128 192">
      <rect width="128" height="192" fill="#cbd5e1"/>
      <rect x="8" y="8" width="112" height="176" fill="none" stroke="#94a3b8" stroke-width="2"/>
      <text x="64" y="100" font-family="sans-serif" font-size="14" fill="#475569" text-anchor="middle">No Cover</text>
    </svg>`.trim();
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

/**
 * Read the URL's query string params into a plain object.
 * Not currently used for routing, kept as a small utility
 * in case the app needs to support shareable search links.
 */
function getQueryParams() {
  return Object.fromEntries(new URLSearchParams(window.location.search));
}
