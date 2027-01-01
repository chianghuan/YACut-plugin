# YACut Audio Inspect Reference

Structured audio perception for raw media files and **YACut Draft v1 (`draft.json`)** mixes using `yacut audio analyze`, `yacut audio at`, and `yacut extract-audio`.

---

## 1. Raw Media Loudness, Silence & Rhythm Analysis

### Dialogue & General Footage (LUFS + Silence Windows)
```bash
yacut audio analyze media/clip.mp4 --silence-db -40 --min-silence-ms 300 --json
```
- Key JSON fields: `duration_ms`, `sample_rate`, `channels`, `integrated_lufs`, `max_short_term_lufs`, `max_momentary_lufs`, `true_peak_dbtp`, `lra_lu`, `short_term_lufs[]`, `waveform_peaks[]`, `silence_segments[]` (`{ start_ms, end_ms, duration_ms }`).
- Optional `--peak-ms <N>` tunes the waveform bin window.
- Compute linear dialogue leveling gain from `integrated_lufs`: `volume = 10 ^ ((target_lufs - measured_lufs) / 20)`.

### Music / Rhythm-Driven Edits (BPM, Beats & Energy Drops)
```bash
yacut audio analyze media/bgm.m4a --beats --json
```
- Key JSON fields: `beats_analyzed`, `estimated_bpm`, `bpm_confidence`, `beat_timestamps_ms[]`, `energy_drops_ms[]`.
- Anchor hero cuts, beat-drop montage clusters, and act transitions to real `beat_timestamps_ms` and `energy_drops_ms` rather than guessing intervals.

---

## 2. Speech Extraction & Word-Level `.asr.json` Transcription

Do **not** search for local third-party `whisper` CLIs. Check for existing `.srt`/`.vtt`/`.ass`/`.asr.json` subtitles first; otherwise extract a lightweight `16 kHz` mono WAV and transcribe with your own multimodal audio perception:

```bash
yacut extract-audio media/clip.mp4 -o work/clip_16k.wav --preset audio_asr_16k_wav --json
# Also accepts a multi-track draft.json to export its rendered audio mix:
yacut extract-audio draft.json --resource-root . -o work/mix.wav --json
# Optional custom overrides: --sample-rate <Hz> --channels <1|2>
```

Save word-level timestamps as an external YACut-native `.asr.json` (reference in `draft.json` `assets{}` with `"kind": "subtitle"`).
- **Schema distinction**: External `.asr.json` files accept either `"word"` or `"text"` on word entries, whereas **inline Draft v1 `clip.words[]` strictly requires `"text"`** (using `"word"` inside `clip.words[]` fails `validate` with `UNKNOWN_FIELD` + `INVALID_SUBTITLE_WORD`):
```json
{
  "language": "en",
  "segments": [
    {
      "id": "0",
      "start_ms": 420,
      "end_ms": 1820,
      "text": "Cut on the beat",
      "words": [
        { "word": "Cut", "start_ms": 420, "end_ms": 700 },
        { "word": "on", "start_ms": 700, "end_ms": 920 },
        { "word": "the", "start_ms": 920, "end_ms": 1160 },
        { "word": "beat", "start_ms": 1160, "end_ms": 1820 }
      ]
    }
  ]
}
```
*(For clips `> 5 min`, chunk audio before transcribing so context stays lean.)*

---

## 3. Draft-Level Mix Verification (`audio analyze` + `audio at`)

Verify the rendered multi-track audio mix of `draft.json` before handing off to Review Deck or export:

```bash
# Full-timeline draft mix analysis + diagnostic waveform PNG (overlays cuts, beats, silence, LUFS)
yacut audio analyze draft.json --resource-root . --waveform work/mix_waveform.png --json

# Moment-level per-track and mix inspection at specific timestamps (e.g., dialogue + BGM ducking, transitions)
yacut audio at draft.json --resource-root . --at 1500,3000,5200 --window-ms 100 --json
```

### What to Check
- **`audio analyze draft.json --json`**:
  - `integrated_lufs`, `true_peak_dbtp` (keep `< -1.0 dBTP`), and `lra_lu` (avoid wild loudness swings).
  - `unexpected_silent_ranges[]` (flags accidental mid-timeline audio dropouts) and `video_cuts_ms[]`.
  - Inspect `waveform_path` (`--waveform <out.png>`) visually when diagnosing ducking envelopes or beat-to-cut alignment.
- **`audio at draft.json --at <ms[,ms...]> --window-ms 100 --json`**:
  - `snapshots[]`: `{ timestamp_ms, window_ms, mix_rms_db, mix_peak_db, clipping_risk, silent_gap, active_tracks[] }`
  - `active_tracks[]`: `{ track_id, clip_id, asset_id, muted, source_offset_ms, speed, reversed, clip_volume, track_volume, fade_gain, effective_gain_linear, effective_gain_db, track_rms_db, track_peak_db }`
  - Confirm `clipping_risk == false`, no unintended `silent_gap == true`, and clear dialogue-over-BGM separation (typically `12–20 dB` higher `track_rms_db` on dialogue than BGM under speech).
