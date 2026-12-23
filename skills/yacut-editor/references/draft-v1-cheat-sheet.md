# Draft v1 Schema Cheat Sheet (TODO)

> **Status**: TODO — distill `docs/draft_v1_schema_guide.md` and `docs/schema/draft.v1.schema.json` from `YACut-cli` into a compact, token-efficient reference for AI agents.

## Planned Sections
- [ ] Top-level structure (`version`, `canvas`, `assets`, `tracks`, `params`)
- [ ] Asset kinds (`video`/`audio`/`image`/`font`/`subtitle`/`.yafx`/`.cube` IDT/`color_override`)
- [ ] Track & clip schemas (`video`, `audio`, `image`, `text`, `subtitle` + `transitions[]` + `effects[]`)
- [ ] Coordinate systems & keyframe easing (`AnimTrack`, Bezier handles, clip-local ms vs effect `[0, 1]`)
- [ ] Rich text `text_style` (`spans[]`, `animators[]`, partial-span `.yafx` stacking)
- [ ] Common `yacut validate --json` error codes & one-line repairs
