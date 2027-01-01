# Recipe 2 — 9:16 Vertical Short with Animated Title, Partial-Span `.yafx` Neon & SRT Subtitles

**Edit Script**:
- **Deliverable**: `1080p` `9:16` (`1080x1920`), `--workflow short_video_vertical`, `--preset tiktok_1080p_vertical` (`-14 LUFS`), total `3000 ms`.
- **Layers**:
  - `v-main` (`layer: 0`): `clip` `0..3000 ms` (`in: 4000`)
  - `v-title` (`layer: 1`): `"YACUT NEON LAUNCH"` with animated slide/scale (`0.92 → 1.0`)/opacity, yellow highlight on `"YACUT"` (`[0, 5)` in L1 `spans[]`), and partial-span `text_neon_fire.yafx` on `"NEON"` (`[6, 10)` in L2 `clip.effects[]`)
  - `sub-en`: external `subtitles/captions.srt` (or `.asr.json`) anchored `bottom_center` with `margin_y: 0.18` (safely above TikTok/Reels bottom UI bar).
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
          "margin_x": 0.14,
          "margin_y": 0.18
        }
      }
    },
    "clips": {
      "v-title/c-title": {
        "x": 0.0,
        "y": {
          "keyframes": [
            { "t": 0, "v": -0.32, "easing": "ease_out" },
            { "t": 350, "v": -0.24 }
          ]
        },
        "scale": {
          "keyframes": [
            { "t": 0, "v": 0.92, "easing": "ease_out" },
            { "t": 350, "v": 1.0 }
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
          "stroke_width": 3.0,
          "spans": [
            { "start": 0, "end": 5, "color": "#FACC15FF" }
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
              { "t": 0, "v": 1.2, "easing": "ease_in_out" },
              { "t": 1500, "v": 2.2, "easing": "ease_in_out" },
              { "t": 3000, "v": 1.4 }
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
```
