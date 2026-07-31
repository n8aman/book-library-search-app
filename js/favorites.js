/**
 * favorites.js
 * Handles reading/writing the user's favorite books to
 * localStorage. Stores the full flattened book object so
 * favorites can be viewed offline without another API call.
 */

const Favorites = (() => {
  const STORAGE_KEY = 'bookLibrary.favorites';

  function getAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (error) {
      console.error('Could not read favorites from localStorage:', error);
      return [];
    }
  }

  function saveAll(favorites) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch (error) {
      console.error('Could not save favorites to localStorage:', error);
    }
  }

  function isFavorite(bookId) {
    return getAll().some((book) => book.id === bookId);
  }

  function add(book) {
    const favorites = getAll();
    if (favorites.some((b) => b.id === book.id)) return favorites;
    favorites.unshift(book);
    saveAll(favorites);
    return favorites;
  }

  function remove(bookId) {
    const favorites = getAll().filter((book) => book.id !== bookId);
    saveAll(favorites);
    return favorites;
  }

  function toggle(book) {
    return isFavorite(book.id) ? remove(book.id) : add(book);
  }

  function getById(bookId) {
    return getAll().find((book) => book.id === bookId) || null;
  }

  function count() {
    return getAll().length;
  }

  return { getAll, isFavorite, add, remove, toggle, getById, count };
})();
