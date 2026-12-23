# YACut Video Editor — Always-On Agent Guardrails

- When editing, analyzing, subtitling, grading, or exporting video/audio with `yacut`, load and follow `skills/yacut-editor/SKILL.md`.
- Always check `yacut doctor --json` before assuming `yacut` is installed; never download or execute remote installers without explicit user consent.
- Only read media files and write outputs inside user-specified directories; never overwrite original source media files in place.
- Follow the full perception-to-planning pipeline before authoring `draft.json`: run `probe`, `inspect-video --contact-sheet` (visually read the sheet), and `audio analyze` as needed, then establish a clear **Edit Script** before generating Draft v1 JSON.
- Always run `yacut validate <draft.json> --resource-root <dir> --json` (and fix all `error` diagnostics) before `yacut export`, and visually inspect rendered draft frames with `yacut inspect-video` prior to final delivery.
