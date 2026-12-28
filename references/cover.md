# Cover Image

Makes `export/cover.jpg` (1080 x 1920) from a clear frame of the video or the user's own photo, in the same look and theme as the video.

## 1. Find the perfect shot

Use the original video, not the cut one, because the best expressions are in the pauses that were cut out:

```bash
node $SKILL/scripts/cover.mjs frames "<source_video>" --out work/cover --transcript work/transcript.json
```

The script drops dark and blurry frames and searches the pauses between words first, when the mouth is usually closed. It cannot see eyes or mouths. **You must look.** Open every `work/cover/sheet-N.jpg`, then judge each frame.

**Accept a frame only if all of these are true:**

| Check | Must be |
| :--- | :--- |
| Eyes | Both fully open and sharp, looking at the camera or just beside it |
| Mouth | Closed and relaxed, or a natural smile. Teeth are fine only in a real smile |
| Expression | Calm, confident, friendly or fitting the topic |
| Face | Whole face visible, not turned away, no hand or object over it |
| Picture | Sharp, well lit, no motion blur, no messy text from the video |

**Reject at once:** closed or half-closed eyes, a blink, mouth open or mid-word, pursed or twisted lips, a grimace, a double chin from a head movement, blurred hands near the face, or anything that looks funny by accident. If you are unsure, reject it.

For every frame that seems good, zoom into the face and check again, because small pictures hide half-closed eyes:

```bash
node $SKILL/scripts/cover.mjs face work/cover/frames/07.jpg --box 0.30,0.25,0.40,0.30 --out work/cover/face-07.jpg
```

- Keep the best three that pass. Never fill the list with a weak frame. Offer one or two if only those pass.
- If none pass, run again with `--count 48`. If there is still none, say so and ask for a photo. Do not use a bad frame.
- For an exact moment, use `--at 0:14`. It saves nine frames around that time, and the same rules apply.
- If more than one person appears, ask who should be on the cover. Never guess a person's name from a face.
- Never retouch, reshape or generate a face, open closed eyes or change an expression. Choose another frame.
- Tell the user once that the still frames you look at are sent to the AI service they are using, while the video stays on their computer.

## 2. Title and layout

Suggest three titles of 2 to 6 words in the caption language, whatever it is. A title must be true to the video and should add curiosity, not repeat the first caption.

| Layout | Suits | Needs |
| :--- | :--- | :--- |
| `A` Bold Title | Most topics | Up to 3 short lines |
| `B` Top Panel | Tips, finance, tutorials. Easiest to read when small | Up to 3 short lines, optional `tag` |
| `C` Big Number | "5 ways", "3 mistakes" | `number`, and space beside the person |
| `D` Magazine | Stories, personal brand | 2 to 4 words |

Write `work/cover/cover.json`. In `title`, `|` starts a new line and `*...*` marks the key words. `face` is the whole head from hair to chin as `[x, y, width, height]`, in parts of the photo from 0 to 1. Measure it from the full frame.

```json
{
  "look": "work/look.json",
  "options": [
    { "layout": "B", "photo": "work/cover/frames/07.jpg", "face": [0.33, 0.31, 0.33, 0.26], "title": "<line one>|*<key words>*", "tag": "<topic>" },
    { "layout": "C", "photo": "work/cover/frames/12.jpg", "face": [0.33, 0.31, 0.33, 0.26], "title": "<title>", "number": "5" }
  ]
}
```

```bash
node $SKILL/scripts/cover.mjs preview work/cover/cover.json --out work/cover/choose.html
```

Fix every `[FAIL]`: it stops a title or number from covering the face, and a face from being cropped. Open `choose.html` for the user. It shows each full cover and its Instagram profile grid view. **Wait for their choice.** They can mix, such as "layout B with photo 2 and title 1". If they liked a layout before, offer it first, so their profile looks consistent.

## 3. Make the cover

```bash
mkdir -p work/cover/final
node $SKILL/scripts/cover.mjs make work/cover/cover.json --pick 1 --out work/cover/final/index.html
npx hyperframes snapshot work/cover/final --at 0 --no-end --elements work/cover/elements.json -o work/cover/snap
node $SKILL/scripts/cover.mjs check work/cover/elements.json --out export/cover.jpg
```

Look at `export/cover.jpg` and `work/cover/grid.jpg` yourself. Check the eyes, mouth and spelling one last time.

- **Instagram:** upload it as the cover when posting. The profile grid shows only the middle 1080 x 1440.
- **YouTube Shorts:** upload it as the thumbnail in YouTube Studio. If the account has no upload option, pick a frame from the Short.
