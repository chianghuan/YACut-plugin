# Recipe 5 — Transparent Lower-Third / Sticker Export (Alpha WebM or ProRes 4444)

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
```
