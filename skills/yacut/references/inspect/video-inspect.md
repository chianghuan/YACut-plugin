# YACut Video Inspect Reference

Structured visual perception for raw media files and **YACut Draft v1 (`draft.json`)** timelines using `yacut probe` and `yacut inspect-video`. Minimize VLM token spend by running cheap JSON metadata/scene scans before rendering targeted visual sheets.

---

## 1. Technical Metadata & Scene Pre-Screen (Zero-Image First Pass)

Run cheap JSON scans before sampling any images:

```bash
yacut probe media/clip.mp4 --json
yacut inspect-video media/clip.mp4 --detect-scenes --json
yacut inspect-video draft.json --resource-root . --detect-scenes --json
```

- **`probe --json`**: display dimensions, `rotation_cw`, rational FPS, duration, HDR/Log color tags (`primaries`, `transfer`), and stream inventory.
- **`inspect-video --detect-scenes --json`** *(does **not** require `-o`)*:
  - `scenes[]`: `{ id, start_ms, end_ms, duration_ms, representative_ms, motion_score, is_static, is_black }`
  - `static_ranges[]`: contiguous low-motion spans (ideal for speeding up idle screencast/typing waits)
  - `black_frames[]`: contiguous black/dead-frame ranges to trim or flag
  - On `draft.json`, uses a fast zero-pixel-scan path derived directly from video-track clip cut boundaries.

---

## 2. Scene-Aware & Targeted Contact Sheets (Token-Efficient Visual Sampling)

Pack multiple shots or key checkpoints into **one** composite image instead of fetching individual frames:

```bash
# Automatic scene-aware contact sheet (1 cell per salient scene, labeled "S01 00:01.2 (3.4s)")
yacut inspect-video media/clip.mp4 -o work/scenes.jpg --contact-sheet auto --by-scene --max-cells 16 --format jpg --json

# Fixed grid with scene selection
yacut inspect-video media/clip.mp4 -o work/scenes_3x3.jpg --contact-sheet 3x3 --by-scene --format jpg --json

# Targeted multi-timestamp or range contact sheet (e.g., 3 key draft checkpoints in 1 PNG)
yacut inspect-video draft.json --resource-root . --at 500,1500,3000 -o work/key_moments.png --contact-sheet 3x1 --format png --json
yacut inspect-video draft.json --resource-root . --range 0:6000:1000 -o work/range_sheet.jpg --contact-sheet 4x2 --format jpg --json
```

- `--contact-sheet auto --by-scene` automatically chooses a compact `cols` in `[2..4]` (`--max-cells` defaults to `16`), preserves first/last scenes, weights interior scenes by duration + motion salience, and returns `scenes` + `selected_scene_ids` in `--json`.
- **Mutual-exclusion rules**:
  - `--detect-scenes` is mutually exclusive with `--by-scene`, `--at`, `--range`, `--keyframes`, `--onion`, and `--contact-sheet`.
  - `--by-scene` **requires** `--contact-sheet` and cannot be combined with `--at` or `--range`.
  - `--at`, `--range`, `--keyframes`, and `--onion` are mutually exclusive; `--contact-sheet` combines with `--at`, `--range`, or `--by-scene` (not `--keyframes` or `--onion`).

---

## 3. On-Demand Composition & Motion Diagnostics

Use these targeted overlays only when verifying a specific layout, safe-zone, legibility, or animation concern:

```bash
# 1) Platform & broadcast safe-area overlay (drawn in full-frame coords BEFORE --crop)
yacut inspect-video draft.json --resource-root . --at 2000 --safe-area -o work/safe_auto.png --json
yacut inspect-video draft.json --resource-root . --at 2000 --safe-area vertical-9x16 -o work/safe_9x16.png --json
yacut inspect-video draft.json --resource-root . --at 2000 --safe-area reels-ads -o work/safe_reels.png --json
yacut inspect-video draft.json --resource-root . --at 2000 --safe-area title-safe -o work/safe_title.png --json
yacut inspect-video draft.json --resource-root . --at 2000 --safe-area 12,14,18,6 -o work/safe_custom.png --json

# 2) OBB bounding boxes + clip_id badges + exact normalized coordinates in JSON
yacut inspect-video draft.json --resource-root . --at 1500 --show-bounds -o work/bounds_1500.png --json

# 3) Normalized crop zoom (top-left x,y,w,h in [0,1], x+w<=1, y+h<=1) for small UI/subtitles
yacut inspect-video draft.json --resource-root . --at 1500 --crop 0.1,0.7,0.8,0.25 -o work/crop_sub.png --json

# 4) Onion-skin motion/easing trajectory (start_ms:end_ms:count, 2 <= count <= 32)
yacut inspect-video draft.json --resource-root . --onion 500:1200:5 -o work/motion_trail.png --json
```

### `--safe-area` Presets & JSON Output
| Value | Margins / Behavior |
| :--- | :--- |
| `auto` *(or bare `--safe-area`)* | `vertical-9x16` when `height > width`; `title-safe` when `width >= height` |
| `vertical-9x16` | Top `12%`, Right `14%`, Bottom `18%`, Left `6%` (TikTok / Douyin / Shorts / Reels UI) |
| `reels-ads` | Top `14%`, Right `6%`, Bottom `35%`, Left `6%` (Reels/Ads heavy lower CTA zone) |
| `title-safe` | Outer `5%` Action-Safe + inner `10%` Title-Safe double dashed rectangle |
| `T,R,B,L` | Custom margins in `0–45` percent or `0.0–0.45` normalized |

When enabled, `--json` includes `safe_area`: `{ preset, top_pct, right_pct, bottom_pct, left_pct, rect_norm }`. `--safe-area` works with `--at`, `--range`, `--contact-sheet`, and `--onion`.
