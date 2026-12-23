# Keyboard Shortcuts & Workspace Modes

## Keyboard Shortcuts

- `/` — focus the archive search input.
- `Escape` — clear active search/filter inputs and close open dropdown menus.

## Analysis Depth Modes

- **Minimal:** concise summary and top metadata.
- **Medium (default):** Summary, Key Takeaways, Keywords, and full text preview.
- **Deep:** adds section map, chunk coverage, comparison, and integrity audit panels.

## Safety Guards

- **Clear All** uses two-step inline confirmation (`Clear All` -> `Confirm Clear?`).
- When backend sets `DISABLE_CLEAR_ALL=true`, bulk deletion returns HTTP `403` and shows a toast message.
