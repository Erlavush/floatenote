# 📋 Floatenote — Complete Feature Analysis & Roadmap

> A minimal clipboard note manager built with **Tauri 2 + React 18 + TypeScript + Vite**.  
> Runs as a lightweight, frameless desktop window (420 × 580 px default) with offline-first local storage (IndexedDB via `idb`).

---

## 🗂 Table of Contents

1. [What Is Floatenote?](#what-is-floatenote)
2. [Tech Stack & Architecture](#tech-stack--architecture)
3. [✅ Currently Implemented Features](#-currently-implemented-features)
4. [🚧 Features Partially Implemented or Needing Polish](#-features-partially-implemented-or-needing-polish)
5. [💡 Proposed New Features](#-proposed-new-features)
6. [🎨 UI / UX Improvements](#-ui--ux-improvements)
7. [⚙️ Performance & Architecture Improvements](#️-performance--architecture-improvements)
8. [🔒 Security & Privacy](#-security--privacy)
9. [📦 Distribution & Deployment](#-distribution--deployment)
10. [Priority Matrix](#priority-matrix)

---

## What Is Floatenote?

**Floatenote** is a fast, always-available desktop clipboard manager disguised as a note-taking app. You paste things in, they become "cards". Cards remember their content type (text, code, URL, image), can be colored, reordered, searched, and deleted with a 30-day trash history. It's designed to float near your workflow without getting in the way.

---

## Tech Stack & Architecture

| Layer                | Technology                                                                            |
| -------------------- | ------------------------------------------------------------------------------------- |
| **Desktop shell**    | Tauri 2 (Rust backend, transparent frameless window)                                  |
| **UI framework**     | React 18 + TypeScript                                                                 |
| **Build tool**       | Vite 5 + `@vitejs/plugin-react`                                                       |
| **Local storage**    | IndexedDB via `idb` v8 (two stores: `active_cards`, `history`)                        |
| **Code editor**      | CodeMirror 6 (`@codemirror/state`, `@codemirror/view`, `@codemirror/lang-javascript`) |
| **Syntax highlight** | highlight.js 11 (card preview, github-dark theme)                                     |
| **PWA support**      | `vite-plugin-pwa` + `manifest.json`                                                   |
| **Styling**          | Vanilla CSS modules per component                                                     |
| **Window**           | 420 × 580 px, resizable (350–800 × 450–900), no decorations, transparent              |

**Data Model:**

```
Card {
  id, content, contentType ('text'|'code'|'url'|'image'),
  language?, color?, createdAt, updatedAt, scrollPosition, sortOrder
}
HistoryCard {
  id, content, contentType, language?, color?,
  createdAt, deletedAt, expiresAt (+30 days)
}
```

---

## ✅ Currently Implemented Features

### 🃏 Card System

- [x] **4 content types** auto-detected on paste: `text`, `code`, `url`, `image`
- [x] **Image cards** — clipboard images stored as base64 data URLs
- [x] **URL cards** — rendered as clickable links with globe icon, opens in browser
- [x] **Code cards** — syntax-highlighted preview via highlight.js (github-dark theme)
- [x] **Text cards** — plain text with fade-mask for overflow preview
- [x] **Empty card creation** — "Add below" button inserts a blank card after any card
- [x] **Expandable card view** — double-click opens a full modal view
- [x] **Code editing in expanded view** — CodeMirror 6 editor with line numbers, JS language support
- [x] **Text editing in expanded view** — auto-focused `<textarea>` with live save (debounced 500ms)
- [x] **Overwrite card** — pastes clipboard content into an existing card (replaces content)
- [x] **Copy card** — copies card text content back to system clipboard
- [x] **Delete card** — moves card to history (soft-delete, 30-day retention)
- [x] **Color labels** — 5 color options (Red, Yellow, Green, Blue, Purple), toggled per card
  - Color accent bar on left edge of card
  - Colored border glow on card container
  - Color persisted in DB and shown in history sidebar
- [x] **Color clear** — remove label from a colored card
- [x] **sortOrder field** — cards maintain a persistent order in the DB

### 🔎 Search

- [x] **Live search bar** in titlebar filters cards by content (case-insensitive)
- [x] **Excludes image cards** from search results (not searchable by text)
- [x] **Empty state message** when search has no results: `No cards match "query"`
- [x] **Clear search** button (×) appears inside search field when typing
- [x] **General empty state** shown when no cards exist at all

### 🔃 Drag-and-Drop Reorder

- [x] **Drag cards vertically** to reorder them in the list
- [x] **Persistent sort order** — new order saved to IndexedDB on drag end
- [x] HTML5 native drag-and-drop (`draggable`, `onDragStart`, `onDragOver`, `onDragEnd`)

### 🕒 History (Trash / Recently Deleted)

- [x] **History sidebar** — slides in from the right, lists last 50 deleted cards
- [x] **Per-item preview** — shows 50-char preview and time since deletion (e.g. "5m ago", "2h ago")
- [x] **Color preserved in history** — color dot shown per history item
- [x] **Restore individual card** — restores card back to active list
- [x] **Ctrl+Z undo** — instantly restores the most recently deleted card (global keyboard shortcut)
- [x] **Clear All History** — bulk wipes the history store (with confirmation dialog)
- [x] **Auto-expire** — history entries older than 30 days are cleaned up on DB open
- [x] **History capped at 50** — oldest entries trimmed when over limit

### 📋 Clipboard Integration

- [x] **PASTE NEW + button** — reads clipboard and creates a new card
- [x] **Image detection** — checks for `image/*` MIME types before falling back to text
- [x] **Content-type auto-detection** (`detectContent.ts`):
  - URLs: regex `/^https?:\/\/[^\s]+$/`
  - Code: keyword heuristic (`const`, `let`, `function`, `class`, `import`, `fn`, `pub`, etc.) + bracket density (> 4)
  - Language detection: JavaScript/TS, Python, Rust, C++, HTML, SQL

### 🖥️ Window & Shell

- [x] **Custom titlebar** (no OS decorations) — frameless Tauri window
- [x] **Transparent background** — supports true transparency via Tauri
- [x] **App icon** — PNG + ICO + ICNS icons bundled
- [x] **PWA manifest** — app is installable as a PWA (via `vite-plugin-pwa`)
- [x] **`Escape` key** closes expanded card modal

### 🔔 Notifications

- [x] **Toast system** — 3 types: `success` (green), `error` (red), `info` (blue-ish)
- [x] **Auto-dismiss** in 2.5 seconds
- [x] Triggered on: Copy, Paste, Overwrite, empty clipboard

---

## 🚧 Features Partially Implemented or Needing Polish

| Feature                           | Current State                                           | What's Missing                                                     |
| --------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------ |
| **CodeMirror language support**   | Only JavaScript extension loaded                        | Other languages (Python, Rust, etc.) not wired up even if detected |
| **Scroll position**               | `scrollPosition` field exists in DB                     | Never actually saved or restored — it's always `0`                 |
| **Drag-and-drop visual feedback** | Reorder works but no visual indicator of drag position  | No placeholder/ghost element while dragging                        |
| **Image card copy**               | `onCopy` is passed but silently does nothing for images | Should copy image to clipboard                                     |
| **URL card in expanded view**     | Shows a link and nothing else                           | Could show a favicon, page title, or iframe preview                |
| **PWA offline experience**        | Plugin installed but no service worker config visible   | Needs a proper precaching strategy                                 |
| **Window drag**                   | Frameless window with no drag region                    | Can't be moved without OS window controls                          |
| **Color picker**                  | 5 fixed colors, popup stays open until color selected   | No custom hex color input                                          |
| **Search**                        | Filters but doesn't scroll or highlight matches         | No match highlighting inside card content                          |

---

## 💡 Proposed New Features

### 🏷️ Organization & Tagging

- [ ] **Tags / Labels** — assign multiple text tags to cards (e.g. `#work`, `#css`, `#todo`)
- [ ] **Tag filter bar** — one-click filter by tag
- [ ] **Card title / nickname** — optional user-defined title shown above card content
- [ ] **Pin cards to top** — starred/pinned cards always float to the top
- [ ] **Card groups / sections** — collapsible named sections to group related cards
- [ ] **Archived cards** — hide cards without deleting (separate from trash)

### ✏️ Editing

- [ ] **Inline text editing** — click card text to edit without opening expand modal
- [ ] **Markdown rendering** — detect and render Markdown content (# headers, **bold**, links, lists)
- [ ] **Rich text card** — basic formatting toolbar (bold, italic, bullet list)
- [ ] **Code language switcher** — manually override detected language in expanded code view
- [ ] **More CodeMirror language packs** — Python, Rust, C++, HTML, CSS, SQL, JSON, YAML, etc.
- [ ] **Code block toggle** — convert text card to code card and back
- [ ] **Auto-save indicator** — show "Saved ✓" next to card when debounce completes

### 📋 Clipboard Features

- [ ] **Clipboard watcher / auto-capture** — automatically capture new clipboard content in the background
- [ ] **Clipboard history** — store last N clipboard entries whether or not user pressed Paste New
- [ ] **Deduplicate** — skip creating a card if identical content already exists
- [ ] **Multi-image support** — paste multiple images from one clipboard event
- [ ] **File attachment cards** — drag a file into the app and store its path/metadata
- [ ] **HTML clipboard** — paste rich HTML from the clipboard and render it

### 🔍 Search & Navigation

- [ ] **Full-text search** with highlighted matches inside card content
- [ ] **Search in history** — search deleted cards in the sidebar
- [ ] **Sort options** — sort by: created date, updated date, content type, color, custom
- [ ] **Filter by content type** — show only code / text / URL / image cards
- [ ] **Filter by color label** — show only cards with a specific color
- [ ] **Keyboard navigation** — arrow keys to move focus between cards
- [ ] **Jump to card** — quick-access by index or name

### 🕒 History & Undo

- [ ] **Undo stack for edits** — Ctrl+Z undoes text edits (currently only undoes deletions)
- [ ] **Per-card history** — view previous versions of an edited card
- [ ] **Restore with original position** — restore a card to where it was in the list
- [ ] **History search** — search through deleted cards
- [ ] **Bulk restore** — checkbox-select multiple history items and restore at once
- [ ] **Expiry countdown** — show how many days remain before a history entry expires

### 🎨 Theming & Appearance

- [ ] **Custom color picker** — user-defined hex/HSL card colors (not just 5 presets)
- [ ] **More built-in color presets** — expand from 5 to 10+ colors
- [ ] **Light mode** — full light theme toggle
- [ ] **Accent color customization** — change the app's blue accent to any color
- [ ] **Card font size setting** — small / medium / large preview font
- [ ] **Compact mode** — denser card list showing more items at once
- [ ] **Custom card width/height** — allow some cards to be taller
- [ ] **Background customization** — custom blur/opacity/color for the transparent window

### 🖼️ Image Cards

- [ ] **Copy image to clipboard** — click copy on an image card to copy it back
- [ ] **Image preview on hover** — larger image tooltip on hover
- [ ] **Image annotation** — draw or annotate directly on an image card
- [ ] **Image resize** — resize stored image before saving (reduce storage)
- [ ] **Screenshot capture** — built-in screen region capture to create an image card

### 🌐 URL / Link Cards

- [ ] **URL preview (OpenGraph)** — fetch page title, description, and thumbnail for URL cards
- [ ] **Favicon display** — show site favicon next to the URL
- [ ] **Open URL shortcut** — single-click to open URL (not just in expanded view)
- [ ] **Shortened URL** — auto-shorten URL card display while keeping full URL

### ⌨️ Shortcuts & Power User

- [ ] **Global hotkey** — OS-level shortcut to bring Floatenote window to front
- [ ] **Quick paste shortcut** — keyboard shortcut to paste clipboard into new card without clicking
- [ ] **Card-specific shortcuts** — `D` to delete focused card, `C` to copy, `E` to expand, etc.
- [ ] **Command palette** — `Ctrl+P` fuzzy search to open/run actions quickly
- [ ] **Multi-select cards** — Shift+click or checkbox to select multiple cards and bulk-delete/copy

### ☁️ Sync & Backup

- [ ] **Export to JSON** — export all cards as a `.json` file for backup
- [ ] **Import from JSON** — restore exported backup
- [ ] **Export to Markdown** — export all text/code cards as a `.md` file
- [ ] **Cloud sync (optional)** — sync cards via Firebase / Supabase / custom server
- [ ] **Cross-device sync** — share cards between PC and mobile using the PWA

### 🔒 Security

- [ ] **Card locking** — lock a card to require a pin/password before reading
- [ ] **Sensitive mode** — blur/hide card content until hovered (for passwords, secrets)
- [ ] **Auto-lock on minimize** — optionally blur all content when window loses focus

### 🖥️ Window Behavior (Tauri)

- [ ] **Always-on-top toggle** — pin the window above all other windows
- [ ] **Window drag region** — custom drag handle in titlebar to move the frameless window
- [ ] **System tray icon** — minimize to tray and open from tray menu
- [ ] **Start with Windows** — option to auto-launch on system startup
- [ ] **Multiple windows** — open a second Floatenote window side-by-side
- [ ] **Window position memory** — restore window to last position on reopen

### 📊 Stats & Insights

- [ ] **Card count display** — show total active cards in titlebar
- [ ] **Storage usage indicator** — show how much IndexedDB space is used
- [ ] **Most-used content type** chart
- [ ] **Activity timeline** — see when cards were created/edited on a timeline

---

## 🎨 UI / UX Improvements

| Area                     | Improvement                                                               |
| ------------------------ | ------------------------------------------------------------------------- |
| **Drag-and-drop**        | Add a ghost/placeholder card while dragging to show insert position       |
| **Card enter animation** | `.card-enter` class exists but improve with smoother spring animation     |
| **Card exit animation**  | Animate cards sliding out when deleted (currently instant removal)        |
| **Expanded card**        | Add slide-in animation on open                                            |
| **History sidebar**      | Add slide-in from right animation for sidebar content items               |
| **Empty state**          | Better illustrated empty state with iconography                           |
| **Loading state**        | Skeleton placeholder cards while DB loads on startup                      |
| **Toast position**       | Make toast dismissable by click                                           |
| **Titlebar**             | Add drag region CSS (`-webkit-app-region: drag`) so user can move window  |
| **Scrollbar**            | Custom styled scrollbar matching the dark theme                           |
| **Accessibility**        | Add ARIA labels to all icon buttons; ensure keyboard tab order is logical |
| **Mobile PWA**           | Responsive layout for PWA mode on mobile devices                          |
| **Onboarding**           | First-run tooltip or walkthrough explaining paste workflow                |
| **Color picker**         | Close color popup on click outside, not just after selection              |

---

## ⚙️ Performance & Architecture Improvements

| Area                                        | Improvement                                                               |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| **Virtualized card list**                   | Use virtual scrolling (e.g. `react-virtual`) for large card sets          |
| **Image compression**                       | Compress images before storing them as base64 to reduce DB size           |
| **Code detection accuracy**                 | Replace heuristic keyword detection with a real parser or `linguist` WASM |
| **DB versioning**                           | Add a migration for `scrollPosition` fix and future schema changes        |
| **Save scroll position**                    | Actually save and restore scroll position per card across sessions        |
| **State management**                        | Consider migrating to Zustand/Jotai for cleaner global state              |
| **Debounce refactor**                       | Move debounce logic into a custom `useDebounce` hook                      |
| **Error boundaries**                        | Wrap card rendering in React Error Boundaries to prevent full crash       |
| **Multiple language support in CodeMirror** | Dynamically import language packs based on detected language              |
| **IndexedDB abstractions**                  | Move all DB calls to a dedicated React Query / SWR layer                  |

---

## 🔒 Security & Privacy

| Area                        | Consideration                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------- |
| **CSP**                     | Currently CSP is `null` in Tauri config — should be tightened for production          |
| **Image data in IndexedDB** | Large base64 images bloat the DB — consider storing images as Blob URLs or filesystem |
| **Clipboard permission**    | `clipboard.read()` requires user permission — handle gracefully with UI guidance      |
| **Sensitive content**       | Cards may contain passwords or API keys — offer masking/locking                       |
| **Export encryption**       | Optionally encrypt JSON export with a user passphrase                                 |

---

## 📦 Distribution & Deployment

| Area                       | Improvement                                                 |
| -------------------------- | ----------------------------------------------------------- |
| **Auto-updater**           | Integrate Tauri's built-in updater to push app updates      |
| **Version number display** | Show app version in the UI (Settings or About)              |
| **Windows installer**      | Bundle as `.msi` or `.exe` installer via Tauri              |
| **macOS notarization**     | Sign and notarize for macOS distribution                    |
| **Linux AppImage**         | Package as AppImage for Linux                               |
| **PWA distribution**       | Host the PWA version on a public URL (GitHub Pages, Vercel) |
| **Changelog**              | Maintain a CHANGELOG.md tied to app releases                |

---

## Priority Matrix

| Priority  | Feature                                             | Effort    | Impact |
| --------- | --------------------------------------------------- | --------- | ------ |
| 🔴 High   | Window drag region (move frameless window)          | Low       | High   |
| 🔴 High   | Copy image card to clipboard                        | Low       | High   |
| 🔴 High   | Drag-and-drop ghost/placeholder visual              | Medium    | High   |
| 🔴 High   | More CodeMirror language packs (Python, Rust, etc.) | Low       | High   |
| 🔴 High   | Card exit animation (slide/fade on delete)          | Low       | High   |
| 🟡 Medium | Inline text editing (click to edit without modal)   | Medium    | High   |
| 🟡 Medium | Always-on-top toggle (Tauri API)                    | Low       | Medium |
| 🟡 Medium | System tray icon                                    | Medium    | Medium |
| 🟡 Medium | Markdown rendering                                  | Medium    | High   |
| 🟡 Medium | Export / Import JSON backup                         | Medium    | High   |
| 🟡 Medium | URL OpenGraph preview                               | High      | Medium |
| 🟡 Medium | Pin cards to top                                    | Low       | Medium |
| 🟡 Medium | Tags / Labels                                       | High      | High   |
| 🟡 Medium | Custom hex color picker                             | Medium    | Medium |
| 🟢 Low    | Cloud sync                                          | Very High | Medium |
| 🟢 Low    | Card locking / sensitive mode                       | High      | Medium |
| 🟢 Low    | Per-card version history                            | High      | Medium |
| 🟢 Low    | Stats & insights dashboard                          | Medium    | Low    |

---

> **Last updated:** 2026-03-10  
> **App version:** 0.1.0  
> **Codebase:** `c:\ErlavushGitHubFiles\floatenote`
