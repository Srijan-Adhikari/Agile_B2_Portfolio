# Cafe Management System — CLIENT

## How to Run

The client is a static HTML/CSS/JS application — no build step needed.

### Option A: VS Code Live Server (Recommended)
1. Open the `CLIENT/` folder in VS Code
2. Install the **Live Server** extension (by Ritwick Dey)
3. Right-click `index.html` → **Open with Live Server**
4. Browser opens at `http://127.0.0.1:5500/CLIENT/index.html`

### Option B: Open file directly
- Just double-click `index.html` in your file browser
- Note: Some browsers block API calls when using `file://` — use Live Server if menu doesn't load

### Option C: Python HTTP server
```bash
cd CLIENT
python3 -m http.server 5500
# Open http://localhost:5500 in your browser
```

---

## Features

- Browse the full cafe menu with category filters
- View all orders and their status
- Add new menu items via a form
- Delete menu items with confirmation
- Place new orders with multiple items
- Mark orders as completed

---

## Assumptions

- The API server must be running at `http://localhost:3000`
- See `API/README.md` for how to start the API
