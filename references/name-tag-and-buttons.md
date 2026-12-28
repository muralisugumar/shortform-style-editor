# Name Tag & Action Buttons

Optional animated elements: a name tag near the start, like/comment/share/save buttons when the speaker asks for them, and a follow or subscribe ending. `scripts/build_cta.mjs` draws them all.

**These details belong to the person editing.** Never fill in a name, role, handle, colour or logo from this skill, its author, an example, or an earlier user. If something is missing, ask.

---

## 1. Ask at editing time

First read `~/.config/shortform-style-editor/profile.json` if it exists. Show what is saved in one line and ask "use these again?". Otherwise ask everything below in **one message**, together with the Edit Plan. Every item can be skipped.

| Ask | Used for | If skipped |
| :--- | :--- | :--- |
| Name and role to show | Name tag | No name tag |
| Where will you post: Instagram, YouTube, or both? | Follow or Subscribe ending | Ask again, because it changes the export |
| Your handle on each platform | Ending | Ending shows the button only |
| Button colours: platform colours or their own brand colours | Buttons and ending | Platform colours |
| Which found requests should get a button? (show the list from section 2) | Buttons | Use only the ones approved |

After the user answers, offer: "Save these for next time?" Include the chosen look, theme, cover layout and any own colours. Save only if they say yes, to `~/.config/shortform-style-editor/profile.json`. Never save it inside this skill folder, so nobody's details reach GitHub.

---

## 2. Find the requests in the transcript

Show a button **only when the speaker really asks**. Search `work/transcript.cut.json` (or the corrected transcript if nothing was cut) for a request like these, then read the full sentence. For another language, look for the same meaning:

| Button | English | Tamil, or mixed with English |
| :--- | :--- | :--- |
| `comment` | comment, tell me below | கமெண்ட், கமென்ட், கருத்து, comment pannunga |
| `share` | share, send this to | ஷேர், பகிருங்கள், அனுப்புங்க, share pannunga |
| `like` | like this video | லைக், like pannunga |
| `save` | save this | சேவ், save pannunga |
| `follow` ending | follow, subscribe | ஃபாலோ, சப்ஸ்கிரைப், follow pannunga |

- **Check the meaning.** "Share market", "share price", "it looks like" and "save money" are not requests.
- Start the button on the spoken word, not before it.
- If the speaker asks for a keyword (*comment "GUIDE"*), use that exact word as `keyword`.
- If nothing is asked for, suggest a follow ending in the plan. Do not add other buttons unless the user wants them.
- Several requests in one breath: suggest the most important one. Too many requests make each one weaker.

---

## 3. Timing & placement

- **Name tag:** after the hook banner has left, usually `3s-6s`, while the speaker is on screen. Never open the video with it.
- **Buttons:** `2s-2.6s` each, one at a time. Hide the persistent CTA pin while a button is on screen.
- **Ending:** the last `2.5s-3s`, on the final spoken line, not on an added blank screen. If the speaker says "follow" in the last two seconds, start the ending a little before the word. This is the one exception to starting on the word. If the style uses a YouTube End-Card, use the end-card or this ending, not both.
- **Position:** `top` is `290` by default, and the script allows only the band between the app header and the captions. Move it if it covers the face. Keep upper-third cards and graphics away from it at that moment.
- Wording follows the caption language of the video.

---

## 4. Build

Write `work/cta.json` with the user's answers. Leave out any part they skipped:

```json
{
  "duration": 0,
  "look": "work/look.json",
  "button_colors": "platform",
  "name_tag": { "name": "<name>", "role": "<role>", "start": 3, "duration": 3 },
  "cues": [
    { "type": "comment", "start": 0, "duration": 2.6, "label": "<Comment>", "keyword": "<KEYWORD>" },
    { "type": "share", "start": 0, "duration": 2.4, "label": "<Share with a friend>" }
  ],
  "end": {
    "start": 0, "duration": 3,
    "instagram": { "handle": "<@handle>", "label": "<Follow>", "done": "<Following>" },
    "youtube": { "handle": "<@handle>", "label": "<Subscribe>", "done": "<Subscribed>" }
  }
}
```

- `look` supplies the font, theme and card colours, and covers English and Tamil. It comes from [looks.md](looks.md).
- `platform` gives Follow and Share Instagram blue, Subscribe YouTube red, and Like a red heart. Use the colours only, never the platforms' logos.
- For the user's own colours, set `"button_colors": "brand"` and add `"brand": { "accent": "<#hex>", "background": "<#hex>", "text": "<#hex>" }`.

Without a look, `brand` is required, and `font` can be `{ "family": "<bundled font>" }`. For non-Latin text, set `font` to `{ "file": "assets/fonts/<font file>" }`, or `{ "local": "<exact font name>" }` for a font already on this computer.

```bash
node $SKILL/scripts/build_cta.mjs work/cta.json --platform instagram --out <project>/compositions/cta.html --sfx work/cta_sfx.json
```

Fix every `[FAIL]`. Mount it once in `index.html`, above the graphics and below the captions:

```html
<div id="scene-cta" class="clip scene-host" data-composition-id="cta" data-composition-src="compositions/cta.html" data-start="0" data-duration="<video seconds>" data-track-index="6" data-track-kind="graphics"></div>
```

`work/cta_sfx.json` lists the sound for each effect with its exact time. Make the sounds from [sfx-cue-map.md](sfx-cue-map.md) and place them at those times, quieter than the voice.

---

## 5. Export for both platforms

The ending says Follow on Instagram and Subscribe on YouTube, so export once per platform:

1. Build with `--platform instagram`, render to `export/final-instagram.mp4`.
2. Build again with `--platform youtube`, render to `export/final-youtube.mp4`.
3. Run `check_export.mjs` on both files.

If the video has no ending, or the user posts to one platform only, export one `export/final.mp4`.
