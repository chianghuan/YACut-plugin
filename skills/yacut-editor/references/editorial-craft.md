# YACut Editorial Craft & Visual Quality Rules (Anti-AI-Slop)

Technical validity (`yacut validate` passing, no black frames) is **necessary but never sufficient**. Apply these editorial and compositional rules in **Step 3 (Edit Script)** and enforce them as hard veto gates in **Step 6 (Visual Inspection)**.

---

## 1. Aspect-Ratio Integrity (Never Blindly Over-Scale)

When source footage orientation conflicts with the target canvas (e.g., `16:9` or `2.35:1` landscape footage into a `9:16` vertical canvas):

- **Hard Scale Ceiling**: **Never** apply `scale > 1.8` to force-fill a mismatched aspect ratio (especially never `3x–4x` on 720p/1080p footage). Extreme zoom destroys sharpness, amplifies compression artifacts, and slices off the subject's face or action.
- **Decision Order**:
  1. **Match native aspect if allowed**: If the user did not strictly require `9:16`, recommend keeping the source's native `16:9` canvas.
  2. **3-Zone Framed Vertical Layout (default when `9:16` is required for wide footage)**:
     - Place the full landscape shot **uncropped** in the middle band (`scale: 1.0`, `x: 0.0`, `y: 0.0` — YACut fits the video width cleanly to the canvas without cutting off the subject).
     - Use the clean upper space for the title/hook and the lower space (above the bottom ~16% platform UI zone) for subtitles or captions.
     - Optional: place a dark, low-opacity (`opacity: 0.25–0.35`) or softly scaled background copy on a lower layer (`layer: 0`) behind the crisp main shot (`layer: 1`) so the framing feels intentional rather than empty black bars.
  3. **Moderate Center-Crop (only when safe)**: Only crop-to-fill when the required `scale <= 1.8`, the source resolution is high enough, and Step 6 confirms the main subject stays centered, sharp, and fully readable.

---

## 2. Editorial Restraint (Anti-AI-Slop)

- **Default to clean Hard Cuts**: Most great edits rely on rhythm, shot selection, and audio continuity — not flashy transitions.
- **Use transitions with intent**:
  - `cross_dissolve` (`300–600 ms`): gentle passage of time or mood shift.
  - Stylized `.yafx` transitions (`burn_wipe`, `glow_burn_wipe`): use **only** when explicitly requested or when the footage's visual energy and palette genuinely match.
- **One focal effect at a time**: Never stack multiple loud `.yafx` filters, heavy strokes, neon glows, and busy transitions onto the same moment. Let the footage breathe.
- **Timing & Pacing**:
  - Fade opening titles out **before** a major transition so text and transition never fight for attention.
  - Avoid linear robotic motion on titles; use `ease_out` for entrances and `ease_in` for exits.

---

## 3. Typography, Color & Safe-Zone Discipline

- **Cohesive Palette**: Pick **1 neutral text color** (typically `#FFFFFFFF`) and at most **1 restrained accent color** derived from the footage or brand. Avoid clashing rainbow highlights.
- **Legibility Over Decoration**: Prefer clean weight hierarchy, subtle dark pill backgrounds (`#00000099`–`#000000BB`), or crisp thin strokes (`2–3 px`) over heavy outlines.
- **Protect Faces & Action**: Never place titles or subtitles across a speaker's face or primary visual action.
- **Platform Safe Zones (`9:16`)**: Keep top titles below `12%` from the top edge, subtitles above `16%` from the bottom edge, and avoid the rightmost `12%` (like/comment/share icons).

---

## 4. Honest Pushback on Asset or Prompt Conflicts

Before authoring `draft.json` (in Step 3), **call out real conflicts honestly** instead of forcing an ugly cut and rationalizing it afterward:
- Source footage is ultra-wide (`2.35:1`) or `16:9` while `9:16` was requested → explicitly explain why a 3-Zone Framed Layout (or keeping `16:9`) preserves clarity instead of blurry `4x` cropping.
- Source clips clash drastically in art style/tone (e.g., bright cartoon vs dark live-action) → note the mismatch and pick the cleanest visual bridge (or ask the user).
- External subtitle text is placeholder/unrelated to the actual video → flag it clearly rather than pretending it fits.

---

## 5. Step 6 Subject-Readability Veto Checklist

In Step 6, inspecting a rendered contact sheet or checkpoint frame **MUST FAIL** (requiring an edit before export) if **any** of the following is true:
- [ ] Main subject is cropped off-frame, cut in half, or reduced to unrecognizable/blurry pixels from excessive scaling.
- [ ] Title or subtitle overlaps a face, clips at canvas edges, or is hard to read against the background.
- [ ] A transition or `.yafx` effect looks jarring, muddy, or visually fights with overlaid text.
- [ ] Color/exposure looks washed out (unconverted Log/HDR) or harshly mismatched across adjacent shots.

Never mark Step 6 as passed merely because "pixels are not black."
