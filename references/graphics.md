# Motion Graphics

Eight ready graphics that explain what the speaker says. `scripts/build_graphics.mjs` draws them in the chosen look and theme. The words, numbers and times always come from the user's own video.

## 1. Find the moments

Read the corrected transcript (after cutting) and mark only the moments that are easier to show than to say:

| Type | Use when the speaker | Needs |
| :--- | :--- | :--- |
| `counter` | Says how a number grows or falls | `from`, `to`, optional `prefix`, `suffix`, `decimals`, `label` |
| `comparison` | Weighs two things | `left` and `right`, each with `title` and up to 3 `points`; optional `winner` |
| `steps` | Explains an order | 2-4 `items` |
| `checklist` | Lists things to have or avoid | 2-4 `items`; `"mark": "cross"` for things to avoid |
| `bars` | Compares amounts | 2-5 `items`, each `label` and `value`; optional `highlight` (index) |
| `ring` | Gives a percentage | `value` from 0 to 100, `label` |
| `flow` | Says how something moves or leads to something | 2-4 `items` |
| `phone` | Explains where to tap | `title`, 2-5 `items`, `tap` (index, from 0) |

- **Use only facts from the video.** Never invent a number, a winner, a menu name or a missing step. If a value is unclear, ask.
- One idea for each graphic. Titles and labels up to 6 words, list items up to 4, in the caption language.
- Leave the speaker visible for at least half of the video, with a gap between graphics.
- For `phone`, use the real menu names the speaker says. Never copy an app's logo or exact design.
- If none of the eight fits, design a custom graphic in HyperFrames with the same look, sizes and safe area.

## 2. Leave the head clear

Measure `head_top` from a frame of the video, as the highest point of the hair in pixels on a 1920 px tall frame. If the speaker moves, use the highest position during the graphics. Cards (`"zone": "top"`) stop above it. Captions also need room below the chin, so check the "Which layout fits" table in [style-archetypes.md](style-archetypes.md) first. When there is no room, the script says so: use `"zone": "full"`, where the graphic fills the screen for a few seconds and the voice continues.

## 3. Let the user choose

Write `work/graphics.json`. `start` is when the graphic appears, a moment before the words. `at` is optional and holds the time each item is spoken, one for each item. Take all times from the word timings.

```json
{
  "look": "work/look.json",
  "duration": 0,
  "head_top": 0,
  "items": [
    { "type": "counter", "start": 6.1, "duration": 3.5, "from": 0, "to": 0, "prefix": "", "label": "<label>", "says": "<spoken line>" },
    { "type": "steps", "start": 14.0, "duration": 5, "title": "<title>", "items": ["<one>", "<two>", "<three>"], "at": [14.6, 16.0, 17.4], "says": "<spoken line>" }
  ]
}
```

```bash
node $SKILL/scripts/build_graphics.mjs work/graphics.json --preview work/frame.jpg --out work/graphics.html
```

Fix every `[FAIL]`, then open `work/graphics.html` for the user. The graphics play on a frame of their own video, each with its number, time and spoken line. **Wait for the choice.** They may keep, skip or change any of them, such as "keep 1 and 3, make 2 a checklist". The preview needs an internet connection to play.

## 4. Build the approved ones

```bash
node $SKILL/scripts/build_graphics.mjs work/graphics.json --out <project>/compositions/graphics.html \
  --sfx work/graphics_sfx.json --cta work/cta.json
```

Leave out `--cta` if there is no name tag, button or ending. Otherwise it stops graphics from sharing the screen with them. Mount the scene once, above the video and below the buttons and captions:

```html
<div id="scene-graphics" class="clip scene-host" data-composition-id="graphics" data-composition-src="compositions/graphics.html" data-start="0" data-duration="<video seconds>" data-track-index="4" data-track-kind="graphics"></div>
```

- `look.mjs apply` must have run on this project, because it copies the fonts.
- Hide the hook banner and the persistent CTA pin while a graphic is on screen.
- `work/graphics_sfx.json` lists a sound and time for each movement. Make the sounds from [sfx-cue-map.md](sfx-cue-map.md), quieter than the voice. Where several fall within a second, keep the most important one.
- Take a snapshot in the middle and near the end of each graphic. Check spelling, numbers against the transcript, and that nothing touches the head.
