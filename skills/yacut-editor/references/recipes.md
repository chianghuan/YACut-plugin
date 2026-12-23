# YACut Editing Recipes

Each recipe pairs a concise **Edit Script** (Step 3 of the workflow) with a **validated Draft v1 JSON** (Step 4) and exact `validate` / `inspect-video` / `export` commands. Replace placeholder relative paths with your project's files under `--resource-root`.

---

## Recipe 1 — Talking-Head Silence-Trimmed Rough Cut + BGM

**Perception summary**: `audio analyze` found a dead-air pause at `3200–4800 ms` in `media/speaker.mp4` (`1920x1080`, 30 fps); contact sheet confirmed clean framing throughout.

**Edit Script**:
- **Deliverable**: `1920x1080` SDR, `--workflow sdr_rec709`, `--preset youtube_1080p_sdr` (`-14 LUFS`), total `6200 ms`.
- **Shots**:
  - `seg-1`: `0..3250 ms` ← `speaker` `in: 0` (50 ms breath pad before cut, `fade_out: 25 ms`)
  - `seg-2`: `3250..6200 ms` ← `speaker` `in: 4750` (50 ms lead-in, `fade_in: 25 ms`)
- **Audio**: BGM `media/bgm.m4a` at `volume: 0.18`, `fade_in: 400`, `fade_out: 600`.
- **Checkpoints**: `1500 ms`, `3250 ms` (jump cut seam), `5500 ms`.

```json
{
  "version": 1,
  "canvas": { "width": 1920, "height": 1080 },
  "assets": {
    "speaker": "media/speaker.mp4",
    "bgm": "media/bgm.m4a"
  },
  "tracks": [
    {
      "id": "v-main",
      "kind": "video",
      "clips": [
        {
          "id": "seg-1",
          "type": "video",
          "asset": "speaker",
          "timeline": { "start": 0, "end": 3250 },
          "source": { "in": 0 }
        },
        {
          "id": "seg-2",
          "type": "video",
          "asset": "speaker",
          "timeline": { "start": 3250, "end": 6200 },
          "source": { "in": 4750 }
        }
      ]
    },
    {
      "id": "a-bgm",
      "kind": "audio",
      "clips": [
        {
          "id": "bgm-1",
          "type": "audio",
          "asset": "bgm",
          "timeline": { "start": 0, "end": 6200 },
          "source": { "in": 0 }
        }
      ]
    }
  ],
  "params": {
    "clips": {
      "seg-1": { "fade_out": 25 },
      "seg-2": { "fade_in": 25 },
      "bgm-1": { "volume": 0.18, "fade_in": 400, "fade_out": 600 }
    }
  }
}
```

```bash
yacut validate draft.json --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
yacut inspect-video draft.json --resource-root . -o work/sheet.jpg --contact-sheet 3x2 --json
yacut export draft.json -o out/talking_head.mp4 --resource-root . --workflow sdr_rec709 --preset youtube_1080p_sdr --json
```

---

## Recipe 2 — 9:16 Vertical Short with Animated Title, Partial-Span `.yafx` Neon & SRT Subtitles

**Edit Script**:
- **Deliverable**: `1080p` `9:16` (`1080x1920`), `--workflow short_video_vertical`, `--preset tiktok_1080p_vertical` (`-14 LUFS`), total `3000 ms`.
- **Layers**:
  - `v-main` (`layer: 0`): `clip` `0..3000 ms` (`in: 4000`)
  - `v-title` (`layer: 1`): `"YACUT NEON LAUNCH"` with animated slide/scale/opacity, yellow highlight on `"YACUT"` (`[0, 5)` in L1 `spans[]`), and partial-span `text_neon_fire.yafx` on `"NEON"` (`[6, 10)` in L2 `clip.effects[]`)
  - `sub-en`: external `subtitles/captions.srt` anchored `bottom_center` with `margin_y: 0.14` (above TikTok/Reels bottom UI bar).
- **Checkpoints**: `500 ms` (title settle), `1500 ms` (neon glow + subtitle), `2800 ms` (fade-out).

```json
{
  "version": 1,
  "canvas": { "preset": "1080p", "aspect": "9:16" },
  "assets": {
    "clip": "media/vertical_clip.mp4",
    "fx_neon": "packages/text_neon_fire.yafx",
    "font_bold": { "kind": "font", "path": "fonts/Inter-Bold.ttf" },
    "srt_en": { "kind": "subtitle", "path": "subtitles/captions.srt", "language": "en" }
  },
  "tracks": [
    {
      "id": "v-main",
      "kind": "video",
      "clips": [
        {
          "id": "c-bg",
          "type": "video",
          "asset": "clip",
          "layer": 0,
          "timeline": { "start": 0, "end": 3000 },
          "source": { "in": 4000 }
        }
      ]
    },
    {
      "id": "v-title",
      "kind": "video",
      "clips": [
        {
          "id": "c-title",
          "type": "text",
          "layer": 1,
          "timeline": { "start": 0, "end": 3000 },
          "text": "YACUT NEON LAUNCH",
          "font_asset": "font_bold",
          "effects": [
            { "id": "fx_title_neon", "asset": "fx_neon", "start": 6, "end": 10 }
          ]
        }
      ]
    },
    {
      "id": "sub-en",
      "kind": "subtitle",
      "language": "en",
      "default": true,
      "asset": "srt_en"
    }
  ],
  "params": {
    "tracks": {
      "sub-en": {
        "text_style": {
          "font_asset": "font_bold",
          "font_size": 44,
          "color": "#FFFFFFFF",
          "stroke_color": "#000000FF",
          "stroke_width": 3.0,
          "background_color": "#00000099",
          "background_radius": 10.0,
          "background_padding_x": 20.0,
          "background_padding_y": 10.0,
          "align": "center",
          "line_height": 1.3
        },
        "subtitle_position": {
          "anchor_preset": "bottom_center",
          "margin_x": 0.08,
          "margin_y": 0.14
        }
      }
    },
    "clips": {
      "v-title/c-title": {
        "x": 0.0,
        "y": {
          "keyframes": [
            { "t": 0, "v": -0.32, "easing": "ease_out" },
            { "t": 500, "v": -0.24 }
          ]
        },
        "scale": {
          "keyframes": [
            { "t": 0, "v": 0.75, "easing": "ease_out" },
            { "t": 500, "v": 1.0 }
          ]
        },
        "opacity": {
          "keyframes": [
            { "t": 0, "v": 0.0, "easing": "ease_out" },
            { "t": 350, "v": 1.0, "easing": "linear" },
            { "t": 2550, "v": 1.0, "easing": "ease_in" },
            { "t": 3000, "v": 0.0 }
          ]
        },
        "text_style": {
          "font_size": 64,
          "color": "#FFFFFFFF",
          "stroke_color": "#0F172AFF",
          "stroke_width": 4.0,
          "spans": [
            { "start": 0, "end": 5, "color": "#FACC15FF" },
            { "start": 6, "end": 10, "color": "#ECFEFFFF", "font_size_scale": 1.18 }
          ]
        }
      }
    },
    "effects": {
      "fx_title_neon": {
        "bypass": false,
        "args": {
          "intensity": {
            "type": "f64",
            "keyframes": [
              { "t": 0.0, "v": 1.2, "easing": "ease_in_out" },
              { "t": 0.5, "v": 2.2, "easing": "ease_in_out" },
              { "t": 1.0, "v": 1.4 }
            ]
          },
          "glow_color": { "type": "rgba", "value": [0.15, 0.85, 1.0, 1.0] }
        }
      }
    }
  }
}
```

```bash
yacut validate draft.json --resource-root . --workflow short_video_vertical --preset tiktok_1080p_vertical --json
yacut export draft.json -o out/vertical_short.mp4 --resource-root . --workflow short_video_vertical --preset tiktok_1080p_vertical --json
```

---

## Recipe 3 — Beat-Synced Montage with `.yafx` Transition, Screen Flare & Time-Stretch

**Edit Script**:
- **Deliverable**: `1920x1080` SDR, `--workflow sdr_rec709`, `--preset youtube_1080p_sdr`, total `6000 ms`.
- **Shots**:
  - `c1`: `0..3000 ms` ← `shot_a` (`in: 1000`, `has_audio: false`)
  - `c2`: `3000..6000 ms` ← `shot_b` (`in: 1500`, `has_audio: false`, `speed: 1.25`)
  - Transition `tr-burn` (`600 ms`, `layout: "handle"`, `overflow: "freeze_edge"`) using `burn_wipe.yafx` between `c1` and `c2`.
  - Overlay `v-fx`: light-leak clip `2500..3700 ms` with `blend_mode: "screen"` and bell-curve opacity.
  - Audio `a-music`: music track `0..6000 ms` with `speed: 1.1`, `preserve_pitch: true`.
- **Checkpoints**: `1500 ms`, `3000 ms` (burn-wipe midpoint + flare peak), `4500 ms`.

```json
{
  "version": 1,
  "canvas": { "width": 1920, "height": 1080 },
  "assets": {
    "shot_a": "media/shot_a.mp4",
    "shot_b": "media/shot_b.mp4",
    "flare": "media/light_leak.mp4",
    "music": "media/track.m4a",
    "fx_burn": "packages/burn_wipe.yafx"
  },
  "tracks": [
    {
      "id": "v-main",
      "kind": "video",
      "clips": [
        {
          "id": "c1",
          "type": "video",
          "asset": "shot_a",
          "has_audio": false,
          "timeline": { "start": 0, "end": 3000 },
          "source": { "in": 1000 }
        },
        {
          "id": "c2",
          "type": "video",
          "asset": "shot_b",
          "has_audio": false,
          "speed": 1.25,
          "timeline": { "start": 3000, "end": 6000 },
          "source": { "in": 1500 }
        }
      ],
      "transitions": [
        {
          "id": "tr-burn",
          "from_clip": "c1",
          "to_clip": "c2",
          "duration": 600,
          "asset": "fx_burn",
          "layout": "handle",
          "alignment": 0.5,
          "overflow": "freeze_edge"
        }
      ]
    },
    {
      "id": "v-fx",
      "kind": "video",
      "clips": [
        {
          "id": "flare-1",
          "type": "video",
          "asset": "flare",
          "has_audio": false,
          "timeline": { "start": 2500, "end": 3700 },
          "source": { "in": 0 }
        }
      ]
    },
    {
      "id": "a-music",
      "kind": "audio",
      "clips": [
        {
          "id": "bgm-1",
          "type": "audio",
          "asset": "music",
          "speed": 1.1,
          "preserve_pitch": true,
          "timeline": { "start": 0, "end": 6000 },
          "source": { "in": 0 }
        }
      ]
    }
  ],
  "params": {
    "clips": {
      "flare-1": {
        "blend_mode": "screen",
        "opacity": {
          "keyframes": [
            { "t": 0, "v": 0.0, "easing": "ease_in_out" },
            { "t": 500, "v": 0.85, "easing": "ease_in_out" },
            { "t": 1200, "v": 0.0 }
          ]
        }
      },
      "bgm-1": { "volume": 0.9, "fade_in": 200, "fade_out": 500 }
    },
    "effects": {
      "tr-burn": {
        "bypass": false,
        "args": {
          "intensity": { "type": "f64", "value": 1.1 },
          "edge_width": { "type": "f64", "value": 0.1 },
          "edge_color": { "type": "rgba", "value": [1.0, 0.45, 0.1, 1.0] }
        }
      }
    }
  }
}
```

---

## Recipe 4 — Multi-Camera Log IDT 3D LUT + Untagged Color Override

**Edit Script**:
- **Deliverable**: `1920x1080` SDR, `--workflow sdr_rec709`, `--preset youtube_1080p_sdr`, total `8000 ms`.
- **Color plan**: Apply `luts/dlogm_to_rec709.cube` IDT on drone Log clip (`dlog_cam`), and explicitly tag untagged capture (`legacy_cam`) as BT.709 limited via `color_override`.

```json
{
  "version": 1,
  "canvas": { "width": 1920, "height": 1080 },
  "assets": {
    "dlog_cam": {
      "path": "media/drone_dlogm.mov",
      "idt": {
        "lut": "luts/dlogm_to_rec709.cube",
        "output_transfer": "bt709",
        "output_primaries": "bt709"
      }
    },
    "legacy_cam": {
      "path": "media/untagged_capture.mp4",
      "color_override": {
        "primaries": "bt709",
        "transfer": "bt709",
        "matrix": "bt709",
        "range": "limited"
      }
    }
  },
  "tracks": [
    {
      "id": "v-main",
      "kind": "video",
      "clips": [
        {
          "id": "c1",
          "type": "video",
          "asset": "dlog_cam",
          "timeline": { "start": 0, "end": 4000 },
          "source": { "in": 0 }
        },
        {
          "id": "c2",
          "type": "video",
          "asset": "legacy_cam",
          "timeline": { "start": 4000, "end": 8000 },
          "source": { "in": 0 }
        }
      ]
    }
  ]
}
```

---

## Recipe 5 — Transparent Lower-Third / Sticker Export (Alpha WebM or ProRes 4444)

**Edit Script**:
- **Deliverable**: `1280x360` transparent overlay with animated PNG badge + lower-third text, exported as `alpha_webm_vp9` (cross-platform web) or `master_prores_4444_alpha` (NLE mezzanine). No background video clip so alpha channel stays transparent.

```json
{
  "version": 1,
  "canvas": { "width": 1280, "height": 360 },
  "assets": {
    "badge": "media/badge.png",
    "font_bold": { "kind": "font", "path": "fonts/Inter-Bold.ttf" }
  },
  "tracks": [
    {
      "id": "v-badge",
      "kind": "video",
      "clips": [
        {
          "id": "c-badge",
          "type": "image",
          "asset": "badge",
          "layer": 0,
          "timeline": { "start": 0, "end": 3000 }
        }
      ]
    },
    {
      "id": "v-label",
      "kind": "video",
      "clips": [
        {
          "id": "c-label",
          "type": "text",
          "layer": 1,
          "timeline": { "start": 200, "end": 2800 },
          "text": "LIVE BREAKING UPDATE",
          "font_asset": "font_bold"
        }
      ]
    }
  ],
  "params": {
    "clips": {
      "c-badge": {
        "x": -0.35,
        "y": 0.0,
        "scale": 0.45,
        "opacity": {
          "keyframes": [
            { "t": 0, "v": 0.0, "easing": "ease_out" },
            { "t": 300, "v": 1.0, "easing": "linear" },
            { "t": 2700, "v": 1.0, "easing": "ease_in" },
            { "t": 3000, "v": 0.0 }
          ]
        }
      },
      "c-label": {
        "x": 0.08,
        "y": 0.0,
        "text_style": {
          "font_size": 48,
          "color": "#FFFFFFFF",
          "background_color": "#DC2626EE",
          "background_radius": 12.0,
          "background_padding_x": 24.0,
          "background_padding_y": 12.0
        }
      }
    }
  }
}
```

```bash
yacut validate draft.json --resource-root . --preset alpha_webm_vp9 --json
yacut export draft.json -o out/lower_third.webm --resource-root . --preset alpha_webm_vp9 --json
```
