/**
 * app.js
 * Main application controller. Wires up the DOM, handles the
 * search/pagination/filter flow, renders results, and connects
 * the Favorites and BooksApi modules to the UI.
 *
 * Depends on: utils.js, api.js, favorites.js (loaded before this file).
 */

// ---- DOM references -------------------------------------------------

const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchBySelect = document.getElementById('search-by');
const yearFilterInput = document.getElementById('year-filter');
const searchBtn = document.getElementById('search-btn');
const searchBtnText = document.getElementById('search-btn-text');
const formError = document.getElementById('form-error');
const suggestionsList = document.getElementById('suggestions-list');

const resultsMeta = document.getElementById('results-meta');
const resultsCountEl = document.getElementById('results-count');
const resultsPageIndicator = document.getElementById('results-page-indicator');
const resultsGrid = document.getElementById('results-grid');

const loadingState = document.getElementById('loading-state');
const emptyState = document.getElementById('empty-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');

const pagination = document.getElementById('pagination');
const prevPageBtn = document.getElementById('prev-page-btn');
const nextPageBtn = document.getElementById('next-page-btn');
const paginationLabel = document.getElementById('pagination-label');

const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');

const favoritesBtn = document.getElementById('favorites-btn');
const favoritesCountEl = document.getElementById('favorites-count');
const favoritesModal = document.getElementById('favorites-modal');
const favoritesModalBody = document.getElementById('favorites-modal-body');
const favoritesModalClose = document.getElementById('favorites-modal-close');

const detailModal = document.getElementById('detail-modal');
const detailModalBody = document.getElementById('detail-modal-body');
const detailModalClose = document.getElementById('detail-modal-close');

// ---- App state --------------------------------------------------------

const state = {
  term: '',
  searchBy: 'title',
  year: '',
  page: 1,
  totalPages: 1,
  lastResults: [],
};

// ---- Init ---------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  updateFavoritesCount();
});

// ---- Theme (dark/light mode toggle — bonus feature) ----------------------

function initTheme() {
  const saved = localStorage.getItem('bookLibrary.theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = saved ? saved === 'dark' : prefersDark;
  setTheme(isDark);
}

function setTheme(isDark) {
  document.documentElement.classList.toggle('dark', isDark);
  themeIcon.textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('bookLibrary.theme', isDark ? 'dark' : 'light');
}

themeToggleBtn.addEventListener('click', () => {
  const isDark = !document.documentElement.classList.contains('dark');
  setTheme(isDark);
});

// ---- Search form ----------------------------------------------------------

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  hideSuggestions();

  const term = searchInput.value.trim();
  if (!term) {
    showFormError('Please enter a book title or author to search for.');
    return;
  }
  hideFormError();

  state.term = term;
  state.searchBy = searchBySelect.value;
  state.year = yearFilterInput.value.trim();
  state.page = 1;

  performSearch();
});

function showFormError(message) {
  formError.textContent = message;
  formError.classList.remove('hidden');
}

function hideFormError() {
  formError.classList.add('hidden');
  formError.textContent = '';
}

// ---- Autocomplete suggestions (bonus feature) -----------------------------

const debouncedSuggest = debounce(async (term) => {
  const suggestions = await BooksApi.suggestTitles(term);
  renderSuggestions(suggestions);
}, 300);

searchInput.addEventListener('input', () => {
  const term = searchInput.value.trim();
  if (term.length < 3) {
    hideSuggestions();
    return;
  }
  debouncedSuggest(term);
});

searchInput.addEventListener('blur', () => {
  // Delay so a click on a suggestion registers before the list is hidden.
  setTimeout(hideSuggestions, 150);
});

function renderSuggestions(suggestions) {
  if (!suggestions.length) {
    hideSuggestions();
    return;
  }
  suggestionsList.innerHTML = suggestions
    .map(
      (title) => `
        <li>
          <button type="button" class="suggestion-item w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition">
            ${escapeHtml(title)}
          </button>
        </li>`
    )
    .join('');
  suggestionsList.classList.remove('hidden');

  suggestionsList.querySelectorAll('.suggestion-item').forEach((btn) => {
    btn.addEventListener('mousedown', () => {
      searchInput.value = btn.textContent.trim();
      hideSuggestions();
      searchForm.requestSubmit();
    });
  });
}

function hideSuggestions() {
  suggestionsList.classList.add('hidden');
  suggestionsList.innerHTML = '';
}

// ---- Search execution -----------------------------------------------------

async function performSearch() {
  setLoadingUI(true);
  hideAllStates();
  showLoadingState();

  try {
    const { totalItems, items, totalPages } = await BooksApi.searchBooks({
      term: state.term,
      searchBy: state.searchBy,
      year: state.year,
      page: state.page,
    });

    state.totalPages = totalPages;

    // Client-side year filter as a safety net: Google Books doesn't
    // offer a strict "exact year" query parameter, so we bias the
    // query text (see api.js) and also filter locally when possible.
    const filtered = state.year
      ? items.filter((book) => {
          const y = extractYear(book.publishedDate);
          return y === Number(state.year) || !book.publishedDate;
        })
      : items;

    state.lastResults = filtered;

    if (!filtered.length) {
      showEmptyState();
    } else {
      showResults(filtered, totalItems);
    }
  } catch (error) {
    console.error('Search failed:', error);
    showErrorState(error);
  } finally {
    setLoadingUI(false);
  }
}

function setLoadingUI(isLoading) {
  searchBtn.disabled = isLoading;
  searchBtnText.textContent = isLoading ? 'Searching…' : 'Search';
}

// ---- UI state management ---------------------------------------------------

function hideAllStates() {
  loadingState.classList.add('hidden');
  loadingState.classList.remove('flex');
  emptyState.classList.add('hidden');
  emptyState.classList.remove('flex');
  errorState.classList.add('hidden');
  errorState.classList.remove('flex');
  resultsMeta.classList.add('hidden');
  resultsMeta.classList.remove('flex');
  pagination.classList.add('hidden');
  pagination.classList.remove('flex');
  resultsGrid.innerHTML = '';
}

function showLoadingState() {
  loadingState.classList.remove('hidden');
  loadingState.classList.add('flex');
}

function showEmptyState() {
  hideAllStates();
  emptyState.classList.remove('hidden');
  emptyState.classList.add('flex');
}

function showErrorState(error) {
  hideAllStates();
  errorMessage.textContent = (error && error.message) || 'Please try again in a moment.';
  errorState.classList.remove('hidden');
  errorState.classList.add('flex');
}

// ---- Rendering: results grid ------------------------------------------------

function showResults(books, totalItems) {
  hideAllStates();

  resultsCountEl.textContent = `${totalItems.toLocaleString()} result${totalItems === 1 ? '' : 's'} found`;
  resultsPageIndicator.textContent = `Page ${state.page} of ${state.totalPages}`;
  resultsMeta.classList.remove('hidden');
  resultsMeta.classList.add('flex');

  resultsGrid.innerHTML = '';
  books.forEach((book) => resultsGrid.appendChild(buildBookCard(book)));

  updatePaginationUI();
}

function buildBookCard(book) {
  const card = document.createElement('article');
  card.className = 'book-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden flex flex-col shadow-sm hover:shadow-md transition-shadow';

  const cover = book.coverUrl || placeholderCoverDataUri();
  const isFav = Favorites.isFavorite(book.id);
  const year = extractYear(book.publishedDate) || '—';

  card.innerHTML = `
    <button type="button" class="view-details-btn text-left" data-book-id="${escapeHtml(book.id)}">
      <img src="${cover}" alt="Cover of ${escapeHtml(book.title)}" class="book-cover w-full" loading="lazy" />
    </button>
    <div class="p-4 flex flex-col flex-1 gap-1.5">
      <button type="button" class="view-details-btn text-left" data-book-id="${escapeHtml(book.id)}">
        <h3 class="font-semibold text-sm leading-snug line-clamp-2 hover:text-brand-600 dark:hover:text-brand-500 transition-colors" title="${escapeHtml(book.title)}">
          ${escapeHtml(book.title)}
        </h3>
      </button>
      <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">${escapeHtml(book.authors.join(', '))}</p>
      <p class="text-xs text-slate-400 dark:text-slate-500">${escapeHtml(String(year))} · ${escapeHtml(book.publisher)}</p>
      <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 mt-1">${escapeHtml(truncateText(book.description, 140))}</p>

      <div class="flex items-center justify-between mt-auto pt-3">
        ${
          book.previewLink
            ? `<a href="${escapeHtml(book.previewLink)}" target="_blank" rel="noopener noreferrer" class="text-xs font-medium text-brand-600 dark:text-brand-500 hover:underline">Preview →</a>`
            : `<span class="text-xs text-slate-300 dark:text-slate-600">No preview</span>`
        }
        <button
          type="button"
          class="favorite-btn text-lg leading-none"
          data-book-id="${escapeHtml(book.id)}"
          aria-pressed="${isFav}"
          aria-label="${isFav ? 'Remove from favorites' : 'Add to favorites'}"
          title="${isFav ? 'Remove from favorites' : 'Add to favorites'}"
        >${isFav ? '❤️' : '🤍'}</button>
      </div>
    </div>
  `;

  // Wire up "view details"
  card.querySelectorAll('.view-details-btn').forEach((btn) => {
    btn.addEventListener('click', () => openDetailModal(book));
  });

  // Wire up favorite toggle
  const favBtn = card.querySelector('.favorite-btn');
  favBtn.addEventListener('click', () => {
    Favorites.toggle(book);
    const nowFav = Favorites.isFavorite(book.id);
    favBtn.textContent = nowFav ? '❤️' : '🤍';
    favBtn.setAttribute('aria-pressed', String(nowFav));
    favBtn.classList.add('heart-pop');
    setTimeout(() => favBtn.classList.remove('heart-pop'), 300);
    updateFavoritesCount();
  });

  return card;
}

// ---- Pagination (bonus feature) ---------------------------------------------

function updatePaginationUI() {
  if (state.totalPages <= 1) {
    pagination.classList.add('hidden');
    pagination.classList.remove('flex');
    return;
  }
  pagination.classList.remove('hidden');
  pagination.classList.add('flex');
  paginationLabel.textContent = `Page ${state.page} of ${state.totalPages}`;
  prevPageBtn.disabled = state.page <= 1;
  nextPageBtn.disabled = state.page >= state.totalPages;
}

prevPageBtn.addEventListener('click', () => {
  if (state.page <= 1) return;
  state.page -= 1;
  performSearch();
  scrollToResultsTop();
});

nextPageBtn.addEventListener('click', () => {
  if (state.page >= state.totalPages) return;
  state.page += 1;
  performSearch();
  scrollToResultsTop();
});

function scrollToResultsTop() {
  resultsMeta.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---- Favorites modal --------------------------------------------------------

function updateFavoritesCount() {
  favoritesCountEl.textContent = String(Favorites.count());
}

favoritesBtn.addEventListener('click', () => {
  renderFavoritesModal();
  openModal(favoritesModal);
});

favoritesModalClose.addEventListener('click', () => closeModal(favoritesModal));
favoritesModal.addEventListener('click', (event) => {
  if (event.target === favoritesModal) closeModal(favoritesModal);
});

function renderFavoritesModal() {
  const favorites = Favorites.getAll();

  if (!favorites.length) {
    favoritesModalBody.innerHTML = `
      <div class="col-span-full flex flex-col items-center justify-center py-10 text-center text-slate-500 dark:text-slate-400">
        <span class="text-3xl mb-2" aria-hidden="true">💔</span>
        <p class="text-sm">You haven't saved any favorites yet.</p>
      </div>`;
    return;
  }

  favoritesModalBody.innerHTML = '';
  favorites.forEach((book) => {
    const cover = book.coverUrl || placeholderCoverDataUri();
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'flex gap-3 text-left p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition';
    item.innerHTML = `
      <img src="${cover}" alt="Cover of ${escapeHtml(book.title)}" class="w-14 h-20 object-cover rounded shrink-0 book-cover" />
      <div class="min-w-0">
        <p class="font-semibold text-sm line-clamp-2">${escapeHtml(book.title)}</p>
        <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">${escapeHtml(book.authors.join(', '))}</p>
      </div>
    `;
    item.addEventListener('click', () => {
      closeModal(favoritesModal);
      openDetailModal(book);
    });
    favoritesModalBody.appendChild(item);
  });
}

// ---- Book detail modal --------------------------------------------------------

function openDetailModal(book) {
  const cover = book.coverUrl || placeholderCoverDataUri();
  const isFav = Favorites.isFavorite(book.id);
  const year = extractYear(book.publishedDate) || 'Unknown';

  document.getElementById('detail-modal-title').textContent = book.title;

  detailModalBody.innerHTML = `
    <div class="flex flex-col sm:flex-row gap-5">
      <img src="${cover}" alt="Cover of ${escapeHtml(book.title)}" class="book-cover w-32 sm:w-36 rounded-lg self-center sm:self-start shrink-0" />
      <div class="min-w-0 flex-1">
        <p class="text-sm text-slate-500 dark:text-slate-400">${escapeHtml(book.authors.join(', '))}</p>
        <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm mt-3">
          <dt class="text-slate-400 dark:text-slate-500">Published</dt>
          <dd>${escapeHtml(String(year))}</dd>
          <dt class="text-slate-400 dark:text-slate-500">Publisher</dt>
          <dd>${escapeHtml(book.publisher)}</dd>
        </dl>
        <button
          type="button"
          id="detail-favorite-btn"
          class="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition"
        >
          <span id="detail-favorite-icon">${isFav ? '❤️' : '🤍'}</span>
          <span id="detail-favorite-label">${isFav ? 'Remove favorite' : 'Add to favorites'}</span>
        </button>
      </div>
    </div>

    <p class="text-sm leading-relaxed mt-5 text-slate-600 dark:text-slate-300">${escapeHtml(book.description)}</p>

    ${
      book.previewLink
        ? `<a href="${escapeHtml(book.previewLink)}" target="_blank" rel="noopener noreferrer" class="inline-block mt-5 text-sm font-medium text-brand-600 dark:text-brand-500 hover:underline">Open preview on Google Books →</a>`
        : `<p class="mt-5 text-sm text-slate-400 dark:text-slate-500">No preview link available for this book.</p>`
    }
  `;

  const favBtn = document.getElementById('detail-favorite-btn');
  const favIcon = document.getElementById('detail-favorite-icon');
  const favLabel = document.getElementById('detail-favorite-label');
  favBtn.addEventListener('click', () => {
    Favorites.toggle(book);
    const nowFav = Favorites.isFavorite(book.id);
    favIcon.textContent = nowFav ? '❤️' : '🤍';
    favLabel.textContent = nowFav ? 'Remove favorite' : 'Add to favorites';
    updateFavoritesCount();
    syncFavoriteButtonsInGrid(book.id, nowFav);
  });

  openModal(detailModal);
}

/** Keep the heart icon on a result card in sync if toggled from the modal. */
function syncFavoriteButtonsInGrid(bookId, isFav) {
  const btn = resultsGrid.querySelector(`.favorite-btn[data-book-id="${cssEscape(bookId)}"]`);
  if (!btn) return;
  btn.textContent = isFav ? '❤️' : '🤍';
  btn.setAttribute('aria-pressed', String(isFav));
}

function cssEscape(value) {
  return window.CSS && CSS.escape ? CSS.escape(value) : value;
}

detailModalClose.addEventListener('click', () => closeModal(detailModal));
detailModal.addEventListener('click', (event) => {
  if (event.target === detailModal) closeModal(detailModal);
});

// ---- Generic modal helpers --------------------------------------------------

function openModal(modalEl) {
  modalEl.classList.remove('hidden');
  modalEl.classList.add('flex');
  document.body.classList.add('overflow-hidden');
}

function closeModal(modalEl) {
  modalEl.classList.add('hidden');
  modalEl.classList.remove('flex');
  document.body.classList.remove('overflow-hidden');
}

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!detailModal.classList.contains('hidden')) closeModal(detailModal);
  if (!favoritesModal.classList.contains('hidden')) closeModal(favoritesModal);
});
