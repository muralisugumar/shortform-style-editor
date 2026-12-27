# SFX Cue Map (Content × Emotion × Action)

Use **`earshot`** to generate all one-shot SFX and **`ffmpeg`** to place them at exact timestamps and duck BGM under the voiceover.

---

## 1. Action × Emotion Cue Table

| Tag | Visual Action | Emotion | `earshot make` Prompt / Design | Timing Offset |
| :--- | :--- | :--- | :--- | :--- |
| `hook_slam` | Hook banner/pill drops in | Urgency, pattern-interrupt | `"a tight low sub-bass thump impact for a title reveal"` | `0 ms` (on frame) |
| `card_pop` | Card, icon, or badge appears | Clarity, snappy momentum | `"a soft clean cork pop"` / `receive/cork` | `0 ms` (on frame) |
| `counter_tick` | Numbers/stats tick up or gauge sweeps | Building proof, precision | `"a crisp fast mechanical click"` (or `events=4` ticks) | Start of count |
| `ui_click` | Browser/phone UI tap or 3D cursor click | Tactile, familiar | `"a single crisp mouse click"` / `keyboard/mechanical` | `0 ms` (on tap) |
| `bw_shock_hit` | Frame snaps to B&W on harsh truth | Shock, dread, exposure | `"a deep dark cinematic boom hit"` + lowpass tail | `0 ms` (on B&W snap) |
| `warning_alert` | Red strikethrough, warning triangle, monopoly | Alert, danger | `"two firm wooden warning knocks"` / `warning/knock` | `0 ms` |
| `paper_slide` | Blueprint, contract, or flow diagram slides | Authority, storytelling | `"a crisp paper slide across a desk"` | `-40 ms` |
| `gavel_slam` | Legal contract / gavel appears | Finality, legal weight | `"a wooden gavel slam on a desk"` | `0 ms` |
| `shatter_vfx` | Product/object shatters on dramatic claim | Surprise, collapse | `"a crisp glass and plastic shatter"` | `0 ms` |
| `cash_swoop` | Dollar bills fly across frame | Scale, wealth | `"a fast fluttering paper whoosh"` | `-50 ms` |
| `whip_pan` | Horizontal swipe or PiP swap | Fast pacing | `"a crisp fast air whoosh"` / `send/swoosh` | `-60 ms` (bridge cut) |
| `follow_chime` | Follow or Subscribe button changes to done | Reward, warm finish | `"a soft bright success chime"` | `0 ms` (just after the tap) |
| `flash_cut` | 2-frame white flash transition | Chapter reset | `"a quick camera shutter flash"` / `success/shutter` | `0 ms` |

---

## 2. Generating the Project SFX Kit with `earshot`

1. **Base Motion-Design Kit (one command):**
   ```bash
   earshot make --set film -o assets/sfx/film
   ```
2. **Custom Action/Emotion One-Shots (add only what the edit plan uses):**
   ```bash
   earshot make "a tight low sub-bass thump impact" -o assets/sfx/hook_slam.wav
   earshot make "a deep dark cinematic boom hit" -o assets/sfx/bw_shock_hit.wav
   earshot make "a crisp fast air whoosh" -o assets/sfx/whip_pan.wav
   earshot make "a soft clean cork pop" -o assets/sfx/card_pop.wav
   ```
3. **Verify Audio:**
   Check generated clips are `clean` (no clipping, no cut tail) from `earshot`'s output before mixing.

---

## 3. Mixing & BGM Ducking Rules (`ffmpeg`)

- **Voiceover (A-roll):** Target `-14 to -16 LUFS` (normalized, clear speech).
- **One-Shot SFX:** Level around `-16 to -18 LUFS` so pops/whooshes accent the cut without overpowering speech.
- **BGM Underscore:** Keep at `-24 to -28 LUFS` (or apply `sidechaincompress` keyed by the voiceover track so BGM automatically dips `-6 to -8 dB` whenever the presenter speaks).
- **Final Master:** About `-14 LUFS` for the full mix, with true peak below `-1.0 dBTP`. `scripts/check_export.mjs` measures both.
