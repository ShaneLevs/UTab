# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

UTab is a **uTools plugin** that provides a customizable new-tab page for managing bookmarks/sites. It runs inside the uTools desktop app and uses the uTools DB API for persistence.

## Commands

```bash
npm run dev      # Start Vite dev server (localhost:5173)
npm run build    # Production build to dist/
```

No test runner or linter is configured. `standard` is listed as a devDependency but has no script entry.

## Architecture

### Data Flow

`useConfig` hook (`src/hooks/useConfig.js`) is the single source of truth. It owns all state (items, settings) and exposes CRUD callbacks. `App.jsx` passes everything down as props to `Desktop` — no context providers or state libraries.

Storage layer (`src/utils/storage.js`) wraps `window.utools.db` (CouchDB-like API). Each mutation does optimistic local state update + immediate persistence. Settings are debounced (300ms).

### Data Model (uTools DB)

- **`utab/config`** — `{ items: [{ id, type, name, url, icon?, logoRef?, order, children? }] }`
  - `type: 'site'` — a bookmark. `icon` is auto-fetched favicon URL; `logoRef` references a manually set logo stored separately.
  - `type: 'folder'` — contains `children: [site, ...]`.
- **`utab/settings`** — `{ background: { type, value, direction, blur, darkness }, layout: { iconSize, maxColumns } }`
- **`utab/logo/{siteId}`** — base64 data URI for manually chosen icons.

### Plugin Entry Points (`public/plugin.json`)

- `utab` — opens the main tab page
- `add-bookmark` — triggered by selected text/URL/regex match; pre-fills the add modal
- `add-browser-tab` — saves the current browser tab URL (Chrome, Safari, Firefox, Edge, Arc, etc.)

`App.jsx` listens to `window.utools.onPluginEnter` and routes by `code`.

### Key Component Responsibilities

- **`Desktop/index.jsx`** — grid layout, drag-and-drop (@dnd-kit) with three behaviors: reorder same-type items, site→folder to add, site+site to create a new folder. Uses `DndContext` + `SortableContext`.
- **`AddModal`** — add/edit site form with auto-favicon-fetch and manual icon picker
- **`FolderDrawer`** — folder contents management (open, remove sites, edit)
- **`SettingsDrawer`** — background (gradient/solid/image) and layout (icon size, columns) settings
- **`SearchBar`** — search input; Tab key focuses it globally (handled in Desktop)
- **`GradientDial`** — visual gradient direction picker (CSS conic-gradient based)

### UI Libraries

- **@lobehub/ui** — ThemeProvider, ActionIcon, Modal, Input, etc.
- **antd v6** — additional components
- **lucide-react** — icons
- **@dnd-kit** — drag-and-drop (core, sortable)

### Styling

Minimal CSS files (`main.css`, `SettingsDrawer/style.css`). Most styling is inline via `style={}` props.

## Language

The UI is in Chinese (Simplified). Comments, labels, and error messages are in Chinese.
