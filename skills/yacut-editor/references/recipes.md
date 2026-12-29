# YACut Editing Recipes — Lazy-Load Index

Load **only the single recipe** matching your edit pattern (plus [long-form-scale.md](long-form-scale.md) whenever any clip `> 5 min`, cumulative speech `> 10 min`, or timeline `> 25` clips) to keep context lean:

| Pattern | Reference File | Key Draft v1 Features Covered |
| :--- | :--- | :--- |
| **Talking-Head Silence Trim + BGM** | [recipes/talking-head-trim.md](recipes/talking-head-trim.md) | Breath-padded dialogue splices, `25 ms` micro-fades, ducked BGM track |
| **9:16 Vertical Title, Span `.yafx` & SRT** | [recipes/vertical-neon-srt.md](recipes/vertical-neon-srt.md) | `9:16` canvas, keyframed title, L1 `spans[]` + L2 partial-span `.yafx`, external subtitle track |
| **Beat-Synced Montage & `.yafx` Transition** | [recipes/beat-montage-yafx.md](recipes/beat-montage-yafx.md) | External `.yafx` transition (`layout: "handle"`), `screen` blend overlay, `speed` + `preserve_pitch` |
| **Multi-Camera Log IDT 3D LUT & Color Override** | [recipes/log-idt-color.md](recipes/log-idt-color.md) | `assets.<id>.idt` `.cube` 3D LUT conversion + untagged `color_override` |
| **Transparent Lower-Third / Alpha Export** | [recipes/alpha-lower-third.md](recipes/alpha-lower-third.md) | Alpha-preserving PNG + text badge for `alpha_webm_vp9` / `master_prores_4444_alpha` |
| **Long-Form / Multi-Clip Assembly (`> 25` Clips)** | [long-form-scale.md](long-form-scale.md) | `<= 5 min` chunked ASR, subagent isolation, deterministic `build_draft.py` + timeline-remapped `.asr.json` |
