# YACut Review Deck Delivery & Annotation Feedback Protocol

Once `draft.json` passes `yacut validate` and Step 6 self-checks, **open or refresh YACut Review Deck and STOP there** to hand the live preview to the user. Never jump automatically into `yacut export` unless the user explicitly requested an exported output file.

---

## 1. Opening & Reloading Review Deck (By Host)

Whenever the user asks to **`open preview` / `open review deck` / `open plugin`** (「打开预览 / 打开审片台 / 打开插件」)—whether or not a draft exists yet—immediately launch or reuse the local `preview-server` and **always echo the full `preview_url` (including port and `?token=...`) verbatim in your reply** (never omit or redact it; no need to print a bare `token` separately) so the user can open Review Deck or paste the URL into an already-open tab to reconnect.

### Antigravity (`aux_pane` MCP App — when `open_preview` MCP tool is available)
- Call `open_preview(draft_path?, resource_root?, note?)` (all arguments optional—omitting `draft_path` launches an empty server; pass a ~10-char `note` in the user's language, e.g. `"调音量与淡出"` or `"Trim intro"`, to label the auto-saved draft snapshot) to focus and hot-reload the right-side **YACut Review Deck** pane, and include the returned `Local preview URL` (with `?token=...`) in your response.

### Pure CLI Clients (WorkBuddy, Doubao Office, Claude Code, Cursor, Codex, Gemini CLI, OpenClaw, Trae, Windsurf, Copilot, Cline, Roo Code)
- Pass `--static-html <SKILL_DIR>/assets/preview.html` (where `<SKILL_DIR>` is the directory containing `SKILL.md`) so the Review Deck Web UI resolves reliably regardless of install path. `<draft.json|media>` is optional (omitting it launches an empty `preview-server` ready to connect); also supports `--note "<~10-char>"`, `--cpu`, `--port <N>`, and `--idle-timeout-sec <N>`:
  ```bash
  yacut preview open [<draft.json>] [--resource-root <dir>] [--note "<~10-char>"] --static-html <SKILL_DIR>/assets/preview.html --json
  ```
- **Verify load state**: Top-level `"ok": true` only confirms the daemon responded—when opening a draft/media file, always verify `state.loaded == true` and absence of `state.error` in the JSON output.
  - `yacut preview status --json` — inspect daemon state.
  - `yacut preview stop --json` — shut down the preview daemon.
- **Surface `preview_url` by host**:
  - **All hosts (mandatory)**: Always print the full `preview_url` (containing port and `?token=...`) verbatim in your reply.
  - **WorkBuddy**: also call `present_files([preview_url])` (do **not** pass `--open-browser`).
  - **Doubao Office**: also open `preview_url` in the preview panel or present as a clickable link.
  - **Terminal-only agents**: add `--open-browser` on initial open, omitting `--open-browser` on subsequent hot-reloads (`reused: true`).

---

## 2. Annotation Feedback Loop & Coordinate Mapping

When the user clicks **「马上修改」** or asks to apply review notes:

1. **Fetch notes**: call `get_review_notes` (MCP) or `yacut preview notes --json` (CLI).
2. **Parse `notes[]` schema**:
   - Every note includes `timecode` (`"HH:MM:SS.mmm"`), `shape` (`"pin"` | `"rect"` | `"lasso"` | `"timeline"`), `text`, and shape-specific geometry/target:
   - **Canvas annotations (`"pin"` / `"rect"` / `"lasso"`)**: **top-left-origin `[0.0, 1.0]` normalized canvas coordinates**:
     - `"pin"`: `normX`, `normY`
     - `"rect"` / `"lasso"`: `rect.{x1, y1, x2, y2}` bounding box (plus `contour[{x, y}]` for `"lasso"`)
     - **Coordinate conversion to Draft v1 L1 `params.clips.<id>.{x, y}`** (**center-origin**, where `(0.0, 0.0)` is canvas center):
       - **`x = normX - 0.5`**
       - **`y = normY - 0.5`**
       - *(For `subtitle_position`, convert to edge `margin_x` / `margin_y`.)*
   - **Timeline object annotations (`"timeline"`)**: `target.{kind, trackId, clipId?, effectId?, transitionId?, label, startMs?, endMs?}` identifying the exact clip, effect chip, or transition (`kind: "clip" | "effect" | "transition"`) clicked on the multi-track timeline.
3. **Apply, validate, reload & clear**:
   - Patch `draft.json` (preferring L1 `params`) → `yacut validate` → reload Review Deck (`open_preview` or `yacut preview open` with a ~10-char `note`) → clear resolved notes via `clear_review_notes` (MCP) or `yacut preview clear-notes --json` (CLI).

---

## 3. Draft Snapshot History & Undo/Redo

YACut stores full uncompressed `draft.json` snapshots in `<draft_dir>/.yacut-history/<stem>/` (default 50 entries, SHA-256 deduplicated, atomic writes). Snapshots are recorded automatically on Review Deck `open` / `update`, and external manual edits to `draft.json` are auto-saved before any `undo`/`redo`/`restore`.

```bash
yacut history list <draft.json> [--limit N] [--json]
yacut history save <draft.json> [--note "<~10-char>"] [--resource-root <dir>] [--json]
yacut history restore <draft.json> --rev <N> [--resource-root <dir>] [--json]
yacut history clear <draft.json> [--json]
yacut undo <draft.json> [--steps N] [--resource-root <dir>] [--json]
yacut redo <draft.json> [--steps N] [--resource-root <dir>] [--json]
```

- **External asset drift warnings**: Because Draft v1 is pure path-based, `undo` / `redo` / `restore` check referenced external asset fingerprints (size/mtime) against the snapshot and report any modified or missing files in `drifted_assets[]` and `warnings[]`. Surface these warnings to the user if non-empty.
