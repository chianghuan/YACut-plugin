# YACut Video Editor Agent Rules (TODO / Stub)

<!-- TODO: Finalize concise, always-on guardrails for agents driving `yacut` CLI. -->

- When editing video, audio, subtitles, or `.yafx` effects with the local `yacut` CLI, load and follow `skills/yacut-editor/SKILL.md`.
- Always check environment availability via `yacut doctor --json` before assuming `yacut` is installed; never download or execute remote installers without explicit user consent.
- Only read media files and write outputs inside user-specified directories; never overwrite original source media files in place.
- Always run `yacut validate <draft.json> --json` before `yacut export`.
