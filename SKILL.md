---
name: shortform-style-editor
description: Interactive short-form vertical (9:16) video editor that ingests a raw source video, understands its content and emotional arc, matches it to one of 6 proven creator editing styles or to reference videos the user provides, presents an editable plan (colors, captions, stock video/image shopping list with ratios, camera motions, effects, and earshot SFX), transcribes English, Tamil or mixed speech (and other languages), cuts pauses and retakes with approval, sources or generates assets, builds a HyperFrames project, opens the live editor/preview for final tweaks, and exports the final MP4 with a cover image and post copy. Use whenever the user shares a raw video to edit, asks to edit a reel/short in their reference style, or wants an interactive AI video-editing workflow.
---

# Shortform Style Editor

Turn a raw talking-head video (`source/*.mp4` or `.mov`) into a polished 9:16 short-form explainer using an **interactive, plan-first workflow**: understand the video -> correct the transcript -> approve the cuts -> propose a customizable Edit Plan & Asset List -> source/generate assets + `earshot` SFX -> build in **HyperFrames** -> open the live editor/preview for final tweaks -> export with cover and post copy.

**This skill is for anyone, in any language.** Never assume the user's name, role, handle, brand colours, platform or language. Ask while editing. Talk to the user in the language they write in. English and Tamil are fully supported, with fonts included.

Keep the raw file untouched. Working files go in `work/`, final files in `export/`. Write no em dashes in captions, banners or post copy.

In every command below, `SKILL` is the folder that holds this `SKILL.md`, and `MEDIA` is the `scripts` folder of the `media-use` skill, usually beside it. The dependency check prints both. Set them at the start of each command, because they are not remembered between commands.

**Be honest with the user.** When a choice will hurt the video, say so before building. Give the problem, the reason and a better option in one or two plain sentences, then let them decide. Never stay silent to be agreeable, and never call weak work good.

| Speak up when | For example |
| :--- | :--- |
| Something will be hard to watch or read | A 6 second opening with no hook, tiny text, pale text on a light wall |
| Something will be hidden or cropped | Captions under the app's buttons, a cover title outside the profile grid |
| There is too much | Buttons, graphics and effects all fighting for attention |
| A fact looks wrong or has no source | A number in a graphic that differs from the speech, a claim that seems false |
| The footage cannot do what they want | Blurry, dark or noisy video, no good cover shot |
| It could cause trouble | Music, clips or logos they may not have the right to use, or a misleading title |

If they still prefer their choice, do it their way and do not repeat the warning. Hold back only what would mislead viewers, copy someone else's work or change a real person's face. If you were wrong, say so and fix it.

---

## Step 0: Check & Install Companion Skills / Tools

Run the check first. It changes nothing and works on macOS, Windows and Linux:

```bash
node <folder of this SKILL.md>/scripts/setup.mjs --check
```

- If `ALL_READY=true`, note the `SKILL` and `MEDIA` paths it prints and go to Step 1. Do not mention the check to the user.
- If anything is `[MISS]`, handle it for the user instead of sending them to a manual:
  1. Say in one or two plain sentences what is missing and what it is for. Avoid technical words.
  2. Ask once: "Shall I install it for you?" After a yes, run `node <folder of this SKILL.md>/scripts/setup.mjs --yes`, then check again.
  3. If something still fails, give the one next step from the "If something goes wrong" table in [SETUP.md](SETUP.md). Something the user must do alone, such as installing Node.js or typing a password, needs the exact link or command.
- Read the companion `SKILL.md` files (`hyperframes`, `hyperframes-cli`, `earshot`, `media-use`, and `yt-dlp-broll` if installed) before using them.

---

## Step 1: Ingest & Understand the Raw Video

When the user shares a raw video (or points to a `source/` file):

1. **Inspect technical specs:**
   ```bash
   ffprobe -v error -show_entries format=duration:stream=codec_type,width,height,r_frame_rate -of default=noprint_wrappers=1 "<source_video>"
   ```
2. **Ask two things together, only if the user has not already said:**
   - **Spoken language:** English, Tamil, a mix (such as Tamil with English words), or another language.
   - **Caption language for this video:** the same as spoken, or a translation. For a mix, also ask whether each word keeps its own script or everything is written in English letters. Never assume a language.
3. **Transcribe in the spoken language.** Always pass the model, because the HyperFrames default (`small.en`) understands only English and silently turns other languages into English.
   ```bash
   # English
   npx hyperframes transcribe "<source_video>" --model small.en --json
   # Any other language, with its code: ta Tamil, hi Hindi, te Telugu, ml Malayalam, kn Kannada
   npx hyperframes transcribe "<source_video>" --engine whisper --model medium --language <code> --json
   # A mix of two languages, or not sure
   npx hyperframes transcribe "<source_video>" --engine whisper --model medium --json
   ```
   - Tell the user the download size before the first run: `small.en` is about 0.5 GB, `medium` is 1.5 GB, `large-v3` is 3.1 GB. For any language, use a larger model when there are many mistakes (`medium.en` for English, `large-v3` for the rest).
   - Models ending in `.en` are for English speech only.
   - For a mix, `--language` can drop words from the other language. Look for gaps where the speaker is clearly talking, and compare with a run using `--language` for the main language.
   - Copy the result (its path is in the JSON output) to `work/transcript.json`, because the next run overwrites it.
4. **Correct the transcript with the user.** Show it in short timestamped lines and mark words you are unsure of, especially names, brands and numbers. **Wait for corrections.** Save as `work/transcript.corrected.json`, changing text only and keeping one timed entry per word.
5. **Understand the content:**
   - **Topic & Core Hook** (what grabs attention in the first 3-5 seconds).
   - **Key Stats, Brand Names, & Emotional Turns:** Mark shock/truth-bomb lines (candidates for B&W desaturation), numbers (candidates for counters/gauges), and the final CTA (YouTube funnel vs. comment/share).

---

## Step 1B: Cut Pauses & Retakes (with approval)

1. List what you would remove: dead air at the start, pauses longer than `0.7s`, filler words (such as "um", "uh" and "you know" in English, or "அது வந்து" in Tamil, only where they carry no meaning), false starts and repeated takes. For a repeated line, keep the best take and say why. Keep pauses that carry emotion or set up a punchline.
2. Make the last word's `end` in `work/transcript.corrected.json` about `0.4s` later (never past the source length) so the ending can breathe. Then preview the cut without changing any video:
   ```bash
   node $MEDIA/transcript-cut.mjs --input "<source_video>" --transcript work/transcript.corrected.json \
     --remove "0-0.35,12.41-15.02" --remove-fillers "<filler words in the spoken language>" --cut-silence 0.7 --plan > work/segments.json
   ```
   Then set the last segment's `end` in `work/segments.json` to the last word's `end`, because some versions of the tool keep the silence after it.
3. Show a table of removed parts (time, words, reason) with the length before and after. **Wait for approval.** The user can keep any part, or skip cutting completely.
4. Make the cut from the approved segments, then move the corrected transcript onto the new timing:
   ```bash
   node $MEDIA/transcript-cut.mjs --input "<source_video>" --transcript work/transcript.corrected.json \
     --keep "<start-end,start-end from work/segments.json>" --out work/cut.mp4
   node $SKILL/scripts/remap_transcript.mjs --transcript work/transcript.corrected.json \
     --segments work/segments.json --out work/transcript.cut.json
   ```
5. Check two or three cut points for clipped words. Use `work/cut.mp4` and `work/transcript.cut.json` from here on. If the user skipped cutting, use the original video and `work/transcript.corrected.json`.

---

## Step 2: Match Content Type -> Editing Style

**First, check for a reference.** If the user names a video or picture they like, or there is a `reference` folder beside the raw video, follow [references/reference-style.md](references/reference-style.md). The approved style card then replaces the six styles below. If there is none, mention once that they can add one.

Read [references/style-archetypes.md](references/style-archetypes.md) and match the raw video to the closest style:

1. **Behavioral Comparison** (*Split-Card & Retail UI Explainer*)
2. **Investigative Exposé** (*Dual-Host Documentary + B&W Tension Hits + YouTube Funnel*)
3. **Field-Tested Hack** (*Outdoor A-Roll + Vlog Proof Montage + YouTube Funnel*)
4. **Retail Myth-Buster** (*E-Commerce UI + Supply-Chain Flow Diagram*)
5. **Surprising Connection** (*Blueprint & Motion-Graphic Tech Explainer*)
6. **Big-Tech Deal Breakdown** (*Prop-Driven A-Roll + Data Charts & Case-File Aesthetic*)

---

## Step 3: Present Interactive Edit Plan & Wait for User Tweaks

**STOP and present the full Edit Plan in chat before building or downloading anything.** Keep it scannable so the user can reply with tweaks (e.g., *"use orange background with white text for the hook"*, *"skip the YouTube end-card"*, *"I'll drop my own b-roll in assets/"*).

Include all 6 sections in your plan:

1. **Content Summary & Matched Style:**
   - 2-sentence summary of the video + which of the 6 styles was chosen and why, or the approved reference style card.
2. **Visual & Typography Choices (Editable):**
   - **Look & Theme:** Read [references/looks.md](references/looks.md). Show 2-3 looks in dark and light on a frame from the user's own video, and let them choose a number and theme. Offer their saved look first if they have one.
   - **Hook Banner:** Exact 2-line text, in the chosen look. If the user prefers the original style colors, use the pill colors listed for that style.
   - **Captions:** Language chosen in Step 1, the key word to highlight in each caption (at most one), position (`56%–64%`, see the safe zones in the style reference), font from the chosen look, which covers English and Tamil. For other scripts, see [references/looks.md](references/looks.md).
   - **Camera Motion & Effects:** Where A-roll punch-ins (`1.0 -> 1.08x`), background blurs, B&W desaturation snaps, and white flashes will trigger.
3. **Beat-by-Beat Storyboard (2–4s beats):**
   - **Motion graphics:** Read [references/graphics.md](references/graphics.md). List the moments worth showing as a counter, comparison, steps, checklist, bars, ring, flow or phone screen, with the time and spoken line. Preview them on a frame of the user's own video and let them keep, change or skip each one by number.
   - Timestamp range, spoken line/caption, layout zone (Full A-roll / Upper-Third PiP / Split Cards / Full-Screen Graphic), and transition.
4. **Stock Video & Image Shopping List (with Ratios & Sourcing Options):**
   For every external video/image needed, list:
   - **Beat & Purpose** (e.g., `0:06–0:11` struggling worker B-roll)
   - **Visual Description** (what it should look like)
   - **Required Aspect Ratio** (`16:9` for top PiP cards, `9:16` for full-screen B-roll, `1:1` for comparison/product cards)
   - **Sourcing Choice:** Ask the user whether to **(a) download automatically**, **(b) generate with AI (`media-use` or the `image` skill, whichever is installed and set up)**, or **(c) use files they place in `assets/`**.
   *(Note: counters, comparisons, steps, checklists, bar charts, percentage rings, flows and phone screens come from `scripts/build_graphics.mjs`. Anything else, such as price tags or gauges, is built directly in HyperFrames vector HTML/CSS/SVG in the chosen look.)*
5. **SFX & BGM Plan:**
   - Read [references/sfx-cue-map.md](references/sfx-cue-map.md) and list the BGM mood + key `earshot` SFX cues (`hook_slam`, `card_pop`, `bw_shock_hit`, `whip_pan`, etc.).
6. **Name Tag & Action Buttons (optional, ask the user):**
   - Read [references/name-tag-and-buttons.md](references/name-tag-and-buttons.md). Ask for the name, role, platform and handles in this same message, or offer the user's saved details.
   - List each place where the speaker asks for a comment, share, like, save, follow or subscribe, with its time, and suggest which should get an animated button.
   - The user can skip any part. Never show a button for something the speaker did not ask for, unless the user wants it.

Wait for the user's approval or requested edits, and update the plan accordingly.

---

## Step 4: Source Assets & Generate SFX

Once the plan is approved:

1. **Images & Stock Video:**
   - **User-supplied:** Read any files the user placed in `assets/`.
   - **AI-generated:** Use the `media-use` image generation or the `image` skill for clean product shots, desk/legal props, or custom scenes matching the required aspect ratio. If neither is set up, ask the user for a file. Ask before any paid API call or large model download.
   - **Downloaded:** Download stock clips/images (or user-provided URLs via `yt-dlp-broll` / stock search) into `assets/`, and trim/crop to the exact required ratio (`16:9`, `9:16`, or `1:1`) using `ffmpeg`.
2. **SFX & Audio Mix:**
   - Generate the base kit (`earshot make --set film -o assets/sfx/film`) and any custom action/emotion one-shots from [references/sfx-cue-map.md](references/sfx-cue-map.md).
   - Mix/duck BGM and place SFX at exact beat timestamps using `ffmpeg` (or attach audio tracks cleanly inside the HyperFrames timeline).

---

## Step 5: Build HyperFrames Project & Open Live Editor/Preview

**Write the captions first.** Build `work/captions.json` from the corrected transcript, one entry per caption:

```json
[{ "start": 0.2, "end": 1.6, "text": "2 to 5 words", "top": 1075, "bottom": 1200 }]
```

- 2-5 words per caption and at most 3 seconds on screen. Aim for 3-5 in English and 2-3 in languages with long words, such as Tamil.
- Break at a pause or the end of a sentence. Never split a name or a number from its unit.
- For translated captions, translate full sentences first, then split them across the time that sentence is spoken.
- Measure the head from hair to chin in a frame of the edit, then choose the layout with the "Which layout fits" table in [references/style-archetypes.md](references/style-archetypes.md). Use the lowest chin and highest hair if the speaker moves.
- `top` and `bottom` are the real pixel edges of the caption block in the frame. Measure them after the first build and update the file.

```bash
node $SKILL/scripts/check_captions.mjs work/captions.json --face <hair_top>,<chin> --height 1920 --duration <video_seconds>
```

Apply the chosen look first (`look.mjs apply`, see [references/looks.md](references/looks.md)), then build the captions composition from this file with its classes. Fix every `[FAIL]` and run it again after any caption change. **Do not export until it prints `CAPTIONS_OK=true`.**

Follow the `hyperframes` and `hyperframes-cli` skills:

1. Scaffold or update the HyperFrames project (`index.html`, `compositions/`, `assets/`, `hyperframes.json`) with `9:16` (`1080x1920`, `30fps` or matching source).
2. Build the approved motion graphics with `scripts/build_graphics.mjs` as described in [references/graphics.md](references/graphics.md), and fix every `[FAIL]`. Then implement the safe-zone layouts, any custom graphics, GSAP camera motions, B&W desaturation keyframes, and synced captions.
3. If the user approved a name tag, buttons or an ending, build them with `scripts/build_cta.mjs` as described in [references/name-tag-and-buttons.md](references/name-tag-and-buttons.md). Fix every `[FAIL]`.
4. Run quality gates:
   ```bash
   npx hyperframes lint
   npx hyperframes check --json
   npx hyperframes snapshot
   ```
   Inspect snapshot PNGs to verify captions never cover the presenter's face, never overlap the CTA pin, name tag or action buttons, match the positions in `work/captions.json`, and that every letter is drawn correctly with no empty boxes, in every script used. Check that all upper-third graphics fit cleanly.
5. **Open the HyperFrames Editor / Preview** for the user:
   ```bash
   npx hyperframes preview --background
   ```
   (Or `npx hyperframes open` if they prefer the desktop app.)
   Share the preview URL and let the user do final visual tweaks in the editor or ask for more changes in chat.

---

## Step 6: Finalize & Export

When the user confirms they are ready to export:

1. Render the final delivery MP4:
   ```bash
   npx hyperframes render --quality delivery -o export/final.mp4
   ```
   If the ending differs for Instagram and YouTube, export one file for each as described in the name tag and buttons reference, and run every check on both.
2. Run the final check and fix anything marked `[FAIL]`:
   ```bash
   node $SKILL/scripts/check_export.mjs export/final.mp4 --max-seconds 90
   ```
   It checks size, pixel format, length, audio, loudness (about `-14 LUFS`), true peak and a black ending. For a longer video the user approved, raise `--max-seconds`. If loudness fails, use the two-pass `loudnorm` recipe in `media-use` with `-c:v copy`.
3. Look at the first frame, the last frame and 3-4 key frames yourself. Do not say the sound is good; you can only report the measurements.
4. **Cover:** follow [references/cover.md](references/cover.md). Look at real frames and accept only a perfect shot: eyes fully open, mouth closed or a natural smile, sharp, nothing awkward. Show the user 2-3 covers in the video's look, wait for their choice, then make `export/cover.jpg`. If no frame is good enough, ask for a photo.
5. **Post copy:** write `export/post.md` with:
   - Instagram caption: hook line, 1-2 useful lines, one CTA, 3-5 specific hashtags.
   - YouTube Shorts: a title under 60 characters and a 2-line description.
   - Use the caption language of the video unless the user asks for another. Use only facts from the video.
6. Give the user the paths of the final video or videos, `cover.jpg` and `post.md`, with the check results.
