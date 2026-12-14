---
name: shortform-style-editor
description: Interactive short-form vertical (9:16) video editor that ingests a raw source video, understands its content and emotional arc, matches it to one of 6 proven creator editing styles, presents an editable plan (colors, captions, stock video/image shopping list with ratios, camera motions, effects, and earshot SFX), sources or generates assets, builds a HyperFrames project, opens the live editor/preview for final tweaks, and exports the final MP4. Use whenever the user shares a raw video to edit, asks to edit a reel/short in their reference style, or wants an interactive AI video-editing workflow.
---

# Shortform Style Editor

Turn a raw talking-head video (`source/*.mp4` or `.mov`) into a polished 9:16 short-form explainer using an **interactive, plan-first workflow**: understand the video -> propose a customizable Edit Plan & Asset List -> source/generate assets + `earshot` SFX -> build in **HyperFrames** -> open the live editor/preview for final tweaks -> export.

---

## Step 0: Check & Install Companion Skills / Tools

On launch, run the dependency check script:

```bash
bash ~/.agents/skills/shortform-style-editor/scripts/check_dependencies.sh
```

- If `ALL_READY=true`, proceed to Step 1.
- If any **skills** (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `earshot`, `yt-dlp-broll`) or **binaries** (`ffmpeg`, `ffprobe`, `node`, `earshot`) are missing:
  1. Tell the user exactly what is missing.
  2. Offer to install missing skills/packages automatically (or ask for approval before running install commands such as `npx skills add ...`, `brew install ffmpeg`, etc.).
  3. Read the relevant companion `SKILL.md` files (`hyperframes`, `hyperframes-cli`, `earshot`, `media-use`, `yt-dlp-broll`) before using them.

---

## Step 1: Ingest & Understand the Raw Video

When the user shares a raw video (or points to a `source/` file):

1. **Inspect technical specs:**
   ```bash
   ffprobe -v error -show_entries format=duration:stream=codec_type,width,height,r_frame_rate -of default=noprint_wrappers=1 "<source_video>"
   ```
2. **Watch & transcribe with timestamps:**
   - Watch the video directly (or run `npx hyperframes transcribe` / audio extraction if long) to understand:
     - **Topic & Core Hook** (what grabs attention in the first 3–5 seconds).
     - **Language & Captions:** Transcribe spoken Tamil/Tanglish (or other language) into clean, punchy **English 2–5 word caption chunks** with exact `start` / `end` timestamps.
     - **Key Stats, Brand Names, & Emotional Turns:** Mark shock/truth-bomb lines (candidates for B&W desaturation), numbers (candidates for counters/gauges), and the final CTA (YouTube funnel vs. comment/share).

---

## Step 2: Match Content Type -> Editing Style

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

Include all 5 sections in your plan:

1. **Content Summary & Matched Style:**
   - 2-sentence summary of the video + which of the 6 styles was chosen and why.
2. **Visual & Typography Choices (Editable):**
   - **Hook Banner:** Exact 2-line text + pill background color & text color (default per style, e.g., Yellow pill + Black text, or Red pill + White text — user can override, e.g., Orange bg + White text).
   - **Captions:** Color (`White` or `Yellow`), position (`70%–82%` lower-center), font style.
   - **Camera Motion & Effects:** Where A-roll punch-ins (`1.0 -> 1.08x`), background blurs, B&W desaturation snaps, and white flashes will trigger.
3. **Beat-by-Beat Storyboard (2–4s beats):**
   - Timestamp range, spoken line/caption, layout zone (Full A-roll / Upper-Third PiP / Split Cards / Full-Screen Graphic), and transition.
4. **Stock Video & Image Shopping List (with Ratios & Sourcing Options):**
   For every external video/image needed, list:
   - **Beat & Purpose** (e.g., `0:06–0:11` struggling worker B-roll)
   - **Visual Description** (what it should look like)
   - **Required Aspect Ratio** (`16:9` for top PiP cards, `9:16` for full-screen B-roll, `1:1` for comparison/product cards)
   - **Sourcing Choice:** Ask the user whether to **(a) download automatically**, **(b) generate with AI (`image-generator`)**, or **(c) use files they place in `assets/`**.
   *(Note: UI mockups, price tags, gauges, bar/donut charts, and flow diagrams are built directly in HyperFrames vector HTML/CSS/SVG.)*
5. **SFX & BGM Plan:**
   - Read [references/sfx-cue-map.md](references/sfx-cue-map.md) and list the BGM mood + key `earshot` SFX cues (`hook_slam`, `card_pop`, `bw_shock_hit`, `whip_pan`, etc.).

Wait for the user's approval or requested edits, and update the plan accordingly.

---

## Step 4: Source Assets & Generate SFX

Once the plan is approved:

1. **Images & Stock Video:**
   - **User-supplied:** Read any files the user placed in `assets/`.
   - **AI-generated:** Use `image-generator` for clean product shots, desk/legal props, or custom scenes matching the required aspect ratio.
   - **Downloaded:** Download stock clips/images (or user-provided URLs via `yt-dlp-broll` / stock search) into `assets/`, and trim/crop to the exact required ratio (`16:9`, `9:16`, or `1:1`) using `ffmpeg`.
2. **SFX & Audio Mix:**
   - Generate the base kit (`earshot make --set film -o assets/sfx/film`) and any custom action/emotion one-shots from [references/sfx-cue-map.md](references/sfx-cue-map.md).
   - Mix/duck BGM and place SFX at exact beat timestamps using `ffmpeg` (or attach audio tracks cleanly inside the HyperFrames timeline).

---

## Step 5: Build HyperFrames Project & Open Live Editor/Preview

Follow the `hyperframes` and `hyperframes-cli` skills:

1. Scaffold or update the HyperFrames project (`index.html`, `compositions/`, `assets/`, `hyperframes.json`) with `9:16` (`1080x1920`, `30fps` or matching source).
2. Implement all safe-zone layouts, animated SVG/HTML UI mockups & charts, GSAP camera motions, B&W desaturation keyframes, and synced captions.
3. Run quality gates:
   ```bash
   npx hyperframes lint
   npx hyperframes check --json
   npx hyperframes snapshot
   ```
   Inspect snapshot PNGs to verify captions never cover the presenter's face and all upper-third graphics fit cleanly.
4. **Open the HyperFrames Editor / Preview** for the user:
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
2. Verify `export/final.mp4` with `ffprobe` (duration, `1080x1920`, audio stream present) and inspect key frames before handing the final file path to the user.
