# 📚 Book Library Search

A responsive book search application built with **HTML5**, **Tailwind CSS**, and **vanilla JavaScript**, powered by the [Google Books API](https://developers.google.com/books). No frameworks, no build step — just open `index.html` in a browser.

## Features

- 🔎 Search books by **title**, **author**, or anywhere in the record
- 🖼️ Results show cover image, title, author(s), published year, publisher, short description, and a preview link (when available)
- ⏳ Loading indicator while data is fetched
- 🚫 Friendly "No books found. Please try another search." message when a query returns nothing
- ⚠️ Graceful error handling for network/API failures
- ❤️ **Favorites** saved to `localStorage` — click any favorite to reopen its full details
- 📱 Fully responsive layout (mobile, tablet, desktop)

### Bonus features included

- 📅 Filter results by published year
- ⏩ Pagination through search results
- 🌗 Dark / light mode toggle (remembers your preference)
- 🔢 Total result count displayed
- ⌨️ Search suggestions / autocomplete as you type a title

## Project structure

```
book-library-search/
├── index.html          # App shell & markup
├── css/
│   └── style.css       # Small custom styles that complement Tailwind
├── js/
│   ├── app.js           # Main controller: search flow, rendering, modals, pagination
│   ├── api.js            # Google Books API wrapper (search, suggestions)
│   ├── favorites.js      # localStorage-backed favorites store
│   └── utils.js           # Small shared helpers (debounce, escaping, formatting)
├── assets/
│   └── images/           # Static image assets (currently unused — cover art comes from the API)
├── README.md
└── screenshots/           # Place app screenshots here
```

## How it works

1. **Search** — Enter a term, choose whether to search by *Title*, *Author*, or *Anywhere*, optionally add a published year, and hit **Search**.
2. **Results** — `js/api.js` builds a query for the Google Books API (`intitle:` / `inauthor:` prefixes) and normalizes each returned volume into a simple flat object.
3. **Details** — Clicking a book's cover or title opens a modal with the full description and a link to preview it on Google Books.
4. **Favorites** — Clicking the heart icon on any card (or inside the detail modal) saves the book to `localStorage` via `js/favorites.js`. Open the **Favorites** button in the header to browse and reopen saved books at any time — even after closing the browser.
5. **Pagination** — Use the Prev/Next controls under the results grid to page through the full result set (12 results per page).

## Running locally

No build tools or dependencies are required.

```bash
# Option 1: just open the file directly
open index.html

# Option 2: serve it with any static server, e.g.
npx serve .
# or
python3 -m http.server 8000
```

Then visit the app in your browser (e.g. `http://localhost:8000`).

## Notes on the API

- The Google Books API's public `volumes` endpoint is used **without an API key**, which is fine for light/personal use but is subject to Google's anonymous rate limits. If you hit rate limiting, add your own API key in `js/api.js` (`BASE_URL` query string) — see the [Google Books API docs](https://developers.google.com/books/docs/v1/using) for details.
- Google Books doesn't support a strict "exact published year" filter server-side, so the app biases the query text with the year and also applies a client-side filter as a safety net.

## Browser support

Built with modern, widely supported browser APIs (`fetch`, `localStorage`, CSS `aspect-ratio`). Works in all current versions of Chrome, Firefox, Safari, and Edge.
