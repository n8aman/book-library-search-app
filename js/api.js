/**
 * api.js
 * Thin wrapper around the Google Books API.
 * Keeps all fetch/URL-building logic in one place so the
 * rest of the app never talks to `fetch` directly.
 */

const BooksApi = (() => {
  const BASE_URL = 'https://www.googleapis.com/books/v1/volumes';
  const RESULTS_PER_PAGE = 12;

  /**
   * Build the `q` search term for the Google Books API based
   * on the chosen search field (title / author / anywhere).
   */
  function buildQuery(term, searchBy) {
    const cleaned = term.trim();
    if (searchBy === 'title') return `intitle:${cleaned}`;
    if (searchBy === 'author') return `inauthor:${cleaned}`;
    return cleaned; // "anywhere"
  }

  /**
   * Search books. `page` is 1-based; results are converted
   * to `startIndex` internally.
   *
   * Returns: { totalItems, items, page, totalPages }
   * Throws on network/HTTP errors so callers can show a message.
   */
  async function searchBooks({ term, searchBy = 'title', year = '', page = 1 }) {
    if (!term || !term.trim()) {
      throw new Error('Please enter a search term.');
    }

    let q = buildQuery(term, searchBy);
    if (year) {
      // Google Books doesn't have a strict "published year" filter param,
      // so we bias the query text itself; true filtering also happens
      // client-side in app.js against the returned publishedDate.
      q += ` ${year}`;
    }

    const startIndex = (page - 1) * RESULTS_PER_PAGE;
    const url = `${BASE_URL}?q=${encodeURIComponent(q)}&startIndex=${startIndex}&maxResults=${RESULTS_PER_PAGE}&printType=books`;

    let response;
    try {
      response = await fetch(url);
    } catch (networkError) {
      throw new Error('Network error. Please check your connection and try again.');
    }

    if (!response.ok) {
      throw new Error(`Google Books API error (status ${response.status}). Please try again.`);
    }

    const data = await response.json();
    const totalItems = data.totalItems || 0;
    const items = (data.items || []).map(mapVolumeToBook);

    return {
      totalItems,
      items,
      page,
      totalPages: Math.max(1, Math.ceil(totalItems / RESULTS_PER_PAGE)),
    };
  }

  /**
   * Lightweight suggestions lookup for the autocomplete dropdown.
   * Just asks for a handful of titles matching the current input.
   */
  async function suggestTitles(term) {
    if (!term || term.trim().length < 3) return [];
    const url = `${BASE_URL}?q=${encodeURIComponent(`intitle:${term.trim()}`)}&maxResults=5&printType=books`;
    try {
      const response = await fetch(url);
      if (!response.ok) return [];
      const data = await response.json();
      const seen = new Set();
      const suggestions = [];
      (data.items || []).forEach((item) => {
        const title = item.volumeInfo && item.volumeInfo.title;
        if (title && !seen.has(title.toLowerCase())) {
          seen.add(title.toLowerCase());
          suggestions.push(title);
        }
      });
      return suggestions;
    } catch (error) {
      // Suggestions are non-critical; fail silently.
      return [];
    }
  }

  /**
   * Normalize a raw Google Books "volume" object into the
   * flat shape the rest of the app expects.
   */
  function mapVolumeToBook(volume) {
    const info = volume.volumeInfo || {};
    return {
      id: volume.id,
      title: info.title || 'Untitled',
      authors: info.authors || ['Unknown Author'],
      publishedDate: info.publishedDate || '',
      publisher: info.publisher || 'Unknown Publisher',
      description: info.description || 'No description available.',
      coverUrl: normalizeCoverUrl(info.imageLinks),
      previewLink: volume.volumeInfo && volume.volumeInfo.previewLink
        ? volume.volumeInfo.previewLink
        : (volume.accessInfo && volume.accessInfo.webReaderLink) || null,
      infoLink: info.infoLink || null,
    };
  }

  return { searchBooks, suggestTitles, RESULTS_PER_PAGE };
})();
