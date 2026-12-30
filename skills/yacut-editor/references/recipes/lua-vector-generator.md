# Recipe 6 — Lua 5.4 Vector Callout Generator & SVG Trim-Path Overlay (Bare Directory Workflow)

**Edit Script**:
- **Deliverable**: `1920x1080` SDR, `--workflow sdr_rec709`, `--preset youtube_1080p_sdr`, total `5000 ms`.
- **Shots**:
  - `v-bg`: base video `0..5000 ms` (`source.in: 0`).
  - `v-callout`: `type: "graphic"` clip `500..4500 ms` pointing to an **unpacked bare effect directory** `effects/kpi_callout` (manifest `"kind": "generator"`, Lua 5.4 `canvas.render` + `anim.spring` + `text.measure` + `"type": "json"` metrics list — no external compiler needed).
  - `v-hud`: `type: "graphic"` clip `500..4500 ms` referencing a static SVG `media/pointer.svg` animated with L1 `vector_style.trim_end` and `#accent` stroke override.
- **Workflow**: Validate the bare directory with `yacut effect check effects/kpi_callout --json`, reference it directly in `draft.json` (auto hot-reload via `FsStamp -> SHA-256`), and optionally pack later with `yacut effect pack effects/kpi_callout -o packages/kpi_callout.yafx`.
- **Checkpoints**: `1000 ms` (spring entrance + trim-path midpoint), `2500 ms` (settled callout).

### 1. Bare Effect Directory (`effects/kpi_callout/`)

`effects/kpi_callout/package.json`:
```json
{
  "schema_version": 1,
  "id": "com.custom.gen.kpi_callout",
  "version": "1.0.0",
  "kind": "generator",
  "view_box": { "width": 440, "height": 220 },
  "script": { "engine": "lua54", "entry": "script.lua", "function": "eval" },
  "params": [
    { "name": "title", "type": "string", "default": "Q4 Highlights" },
    { "name": "items", "type": "json", "default": "[{\"label\":\"Q1\",\"val\":45},{\"label\":\"Q2\",\"val\":82},{\"label\":\"Q3\",\"val\":96}]" }
  ]
}
```

`effects/kpi_callout/script.lua`:
```lua
function eval(sys, p)
  local enter = anim.timeline(sys.time_sec, {
    { at = { 0.0, 0.5 }, from = 0.0, to = 1.0, easing = anim.spring{ mass = 1.0, stiffness = 220, damping = 18 } }
  })
  local items = p.items or {}
  local count = math.max(1, #items)
  local bar_grad = canvas.linear_gradient(0, 200, 0, 70, { { 0.0, "#0284C7" }, { 1.0, "#38BDF8" } })

  return canvas.render(440, 220, function(c)
    c:with_layer({ opacity = math.min(1.0, enter * 1.4) }, function()
      c:draw_rrect({ x = 2, y = 2, w = 436, h = 216 }, 16, { fill = "#0F172AE6", stroke = "#38BDF8", stroke_width = 2 })
      c:draw_text(p.title or "Metrics", 24, 40, { font_size = 22, font_weight = 700, fill = "#F8FAFC" })
      local slot_w = 384 / count
      local bar_w = math.max(18, slot_w * 0.56)
      for i = 1, #items do
        local val = math.max(0, math.min(100, tonumber(items[i].val) or 0))
        local h = (val / 100) * 116 * math.max(0, math.min(1.15, enter))
        local bx = 28 + (i - 1) * slot_w + (slot_w - bar_w) * 0.5
        c:draw_rrect({ x = bx, y = 184 - h, w = bar_w, h = math.max(2, h) }, 6, { fill_shader = bar_grad })
        local m = text.measure(items[i].label or "", { font_size = 14 })
        c:draw_text(items[i].label or "", bx + (bar_w - m.width) * 0.5, 204, { font_size = 14, fill = "#CBD5E1" })
      end
    end)
  end)
end
```

### 2. Draft v1 JSON (`draft.json`)

```json
{
  "version": 1,
  "canvas": { "width": 1920, "height": 1080 },
  "assets": {
    "bg_video": "media/demo.mp4",
    "gen_callout": "effects/kpi_callout",
    "svg_pointer": "media/pointer.svg"
  },
  "tracks": [
    {
      "id": "v-bg",
      "kind": "video",
      "clips": [
        {
          "id": "c-bg",
          "type": "video",
          "asset": "bg_video",
          "timeline": { "start": 0, "end": 5000 },
          "source": { "in": 0 }
        }
      ]
    },
    {
      "id": "v-callout",
      "kind": "video",
      "clips": [
        {
          "id": "c-callout",
          "type": "graphic",
          "asset": "gen_callout",
          "timeline": { "start": 500, "end": 4500 }
        }
      ]
    },
    {
      "id": "v-hud",
      "kind": "video",
      "clips": [
        {
          "id": "c-pointer",
          "type": "graphic",
          "asset": "svg_pointer",
          "timeline": { "start": 500, "end": 4500 }
        }
      ]
    }
  ],
  "params": {
    "clips": {
      "v-callout/c-callout": {
        "x": -0.26,
        "y": 0.24,
        "args": {
          "title": "Latency Reduction (%)",
          "items": {
            "type": "json",
            "value": [
              { "label": "v1", "val": 38 },
              { "label": "v2", "val": 74 },
              { "label": "v3", "val": 96 }
            ]
          }
        }
      },
      "v-hud/c-pointer": {
        "x": 0.22,
        "y": -0.18,
        "vector_style": {
          "trim_end": {
            "keyframes": [
              { "t": 0, "v": 0.0, "easing": "ease_out" },
              { "t": 900, "v": 1.0 }
            ]
          },
          "overrides": {
            "#accent": { "stroke": "#38BDF8FF", "stroke_width": 4.0 }
          }
        }
      }
    }
  }
}
```
