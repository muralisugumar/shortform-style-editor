# Shortform Style Editor

An interactive AI agent skill for turning raw vertical talking-head videos into polished **9:16 short-form explainers** (Reels / Shorts).

It transcribes your footage in English or Tamil, cuts pauses with your approval, follows one of **6 proven creator editing styles** or your own reference, and presents an **editable plan** (colors, captions, camera motions, B&W shock beats, SFX cues, and a stock video/image shopping list with exact aspect ratios), sources or generates the assets, generates **earshot** SFX, builds a **HyperFrames** project, opens the live preview for final tweaks, and exports the final MP4 with a cover image and post caption. You choose the look, motion graphics, name tag and buttons while editing, and the agent tells you honestly when a choice will hurt the video.

---

## Created By

**Murali Sugumar**
Website: [https://muralisugumar.com/](https://muralisugumar.com/)

---

## Installation

### 1. Install Globally for All Agents (Recommended)

```bash
npx skills add muralisugumar/shortform-style-editor --skill shortform-style-editor -g
```

### 2. Manual Installation

Clone or download this repository into your global skills directory:

```bash
git clone https://github.com/muralisugumar/shortform-style-editor.git ~/.agents/skills/shortform-style-editor
```

---

## Works With

Any AI agent that can **run commands on your computer** and **look at pictures**. It follows the open Agent Skills format (`SKILL.md`).

| Tool | Where to put the skill |
| :--- | :--- |
| Codex, Gemini CLI, Antigravity, Cursor | `~/.agents/skills/` |
| Claude Code | `~/.claude/skills/` (a link to the folder above also works) |
| Other agents | Their own skills folder, or point the agent to `SKILL.md` |

Chat apps in a browser or on a phone cannot do the full edit, because they cannot run FFmpeg and HyperFrames on your videos. The scripts give the same captions, graphics and covers with any agent. Choices such as cuts and titles depend on the AI you use.

---

## Use Your Own Reference

You are not limited to the built-in styles. Put one to three videos or pictures you like in a folder called `reference` beside your raw video:

```text
my-video/
├── raw.mp4
└── reference/
    └── style-i-like.mp4
```

Then ask: *"Edit raw.mp4 in the style of my reference."* The agent studies its pace, layout, captions, colours and graphics, shows you a style card, and waits for your approval. It takes the style, never the footage, music, script or branding.

---

## Prerequisites & Companion Tools

On launch, the skill runs `scripts/check_dependencies.sh` to verify your setup and guide you through installing anything missing.

### Required Binaries
- **Node.js 22+** & `npx`
- **FFmpeg 5.1+** & **FFprobe** (`brew install ffmpeg` on macOS)
- **earshot** (needs Python 3.10+)

### Companion Skills Used
- **`hyperframes`**, **`hyperframes-cli`**, **`hyperframes-registry`**, **`media-use`** — HTML/CSS/GSAP video composition, timeline editing, live Studio preview, and MP4 rendering
- **`earshot`** — Local text-to-SFX generation, film SFX kits, and audio verification
- **`image`** and **`yt-dlp-broll`** (both optional) for AI images and B-roll. Without them, drop your own files into `assets/`

### Install Everything

```bash
# FFmpeg on macOS (on Windows and Linux, use your package manager)
brew install ffmpeg

# Video tools
npx skills add heygen-com/hyperframes --skill '*' -g

# Sound effects: the skill, then the tool
npx skills add Leonxlnx/earshot --skill earshot -g
pip install "earshot @ git+https://github.com/Leonxlnx/earshot"
```

Then check your setup. It should end with `ALL_READY=true`:

```bash
bash ~/.agents/skills/shortform-style-editor/scripts/check_dependencies.sh
```

Works in English and Tamil, including a mix of both, with fonts included. Other languages can be transcribed too, but need a font for their script. Transcription downloads a speech model on first use (about 0.5 GB for English, 1.5 GB for other languages) and runs on your computer.

---

## The 6 Supported Editing Styles

| # | Style Name | Best For | Key Visual & Pacing Signature |
| :--- | :--- | :--- | :--- |
| **1** | **Behavioral Comparison** | "A vs B — which wins?", consumer psychology | Red hook pill, white-bordered split cards, dashed icon badges, live retail price tags, red-bordered top PiP |
| **2** | **Investigative Exposé** | Scams, dark patterns, YouTube teasers | Dual-host cuts, pinned comment CTA, animated stat counters, CIBIL-style gauges, 3D checklist, B&W tension hits, white YouTube end-card |
| **3** | **Field-Tested Hack** | Real-world money/travel hacks + YouTube funnel | Casual outdoor A-roll, yellow hook pill, floating browser UI price-jump mockup, fast vlog B-roll montage, YouTube end-card |
| **4** | **Retail Myth-Buster** | Debunking brand/pricing myths | Yellow hook & captions, e-commerce strikethrough UI, B&W shock freeze, Supply-Chain `Factory → Outlet` flow diagram |
| **5** | **Surprising Connection** | Hidden B2B/tech supply-chain stories | Shatter VFX hook, top-down blueprint schematic, map highlight, 2D thermal/mechanism diagram, dashed-circle zoom |
| **6** | **Big-Tech Deal Breakdown** | Corporate deals, marketing rules, legal stories | Prop-driven A-roll, flying cash VFX, 12-person icon grid, bar & donut charts, signed contract & case-file aesthetic |

---

## Filming Tips

- **Film waist-up, with your head near the middle of the frame.** Captions then fit below your chin and graphics above your head. In a close shot, graphics fill the screen instead.
- Look at the camera and hold a natural smile for two seconds before you start. It gives a better cover.
- Record in a quiet, bright place, and speak close to the microphone.

---

## How to Use

1. **Share a raw video** (e.g., place it in `source/raw.mp4` and ask your agent: *"Edit this video using shortform-style-editor"*).
2. **Choose the caption language and correct the transcript:** as spoken, or translated.
3. **Approve the cuts:** the agent lists pauses, fillers and repeated takes before removing anything.
4. **Review the Interactive Edit Plan:**
   The agent will inspect the video and reply with:
   - **Content Summary & Matched Style** (e.g., *Retail Myth-Buster*).
   - **Visual & Typography Choices** (hook text, captions, B&W shock triggers, camera motions).
   - **Beat-by-Beat Storyboard** (every 2–4 seconds).
   - **Stock Video & Image Shopping List** — each item includes what it should look like, the required aspect ratio (`16:9` for top PiP, `9:16` for full-screen B-roll, `1:1` for cards), and 3 sourcing choices:
     1. **Download automatically**
     2. **Generate with AI**
     3. **Drop your own file into `assets/`**
   - **SFX & BGM Plan** mapped by action and emotion.
   - **Look & Theme:** choose from seven looks in a dark or light theme, previewed on a frame of your own video. Mix fonts and colours, or use your own.
   - **Motion Graphics:** counters, comparisons, steps, checklists, bar charts, percentage rings, flows and phone screens, made from what you say and previewed on your own video. Keep, change or skip each one.
   - **Name Tag & Action Buttons** (optional): the agent asks for your name, role and handles, then adds animated comment, share, like, save and follow/subscribe buttons where you ask for them in the video, in platform or brand colours. Nothing is preset, and your details are never stored in this repository.
5. **Tweak via Chat:**
   Ask for any changes before rendering—for example:
   - *"Use an orange background with white text for the hook banner."*
   - *"Use yellow captions and skip the YouTube end-card."*
   - *"Download the airport B-roll, generate the product shot, and use `assets/clip1.mp4` for beat 3."*
6. **Preview & Finalize in HyperFrames:**
   The agent generates the `earshot` SFX, builds the HyperFrames project, verifies frames with `lint` / `check` / `snapshot`, and opens the live HyperFrames preview/editor (`npx hyperframes preview --background`) so you can inspect and make final tweaks.
7. **Export:**
   Confirm when ready and the agent renders `export/final.mp4`, or one file each for Instagram and YouTube if the endings differ. It then checks size, loudness and the ending.
8. **Choose Your Cover:**
   Pick from covers made from your best frames. You get `export/cover.jpg` and `export/post.md` with your caption and hashtags. The cover uses a clear frame with open eyes and a closed mouth or smile, in one of four layouts you choose.

---

## Repository Structure

```text
shortform-style-editor/
├── SKILL.md                       # Main interactive agent workflow
├── README.md                      # Documentation, credits, and usage guide
├── LICENSE                        # MIT License
├── assets/
│   ├── looks.json                 # Colours, fonts and themes
│   └── fonts/                     # English and Tamil fonts with their licences
├── references/
│   ├── reference-style.md         # Editing from your own reference videos or pictures
│   ├── graphics.md                # Eight motion graphics: when to use them, choosing, building
│   ├── cover.md                   # Choosing the shot, four cover layouts, checks
│   ├── style-archetypes.md        # 6 style blueprints & 9:16 safe-zone rules
│   ├── looks.md                   # Seven looks, dark and light themes, key word rule
│   ├── name-tag-and-buttons.md    # Questions to ask, trigger words, timing and build steps
│   └── sfx-cue-map.md             # Action × Emotion SFX cues & ffmpeg mixing rules
└── scripts/
    ├── check_dependencies.sh      # Verifies binaries and companion skills
    ├── remap_transcript.mjs       # Moves corrected word timings onto the cut video
    ├── build_graphics.mjs         # Builds the motion graphics from the spoken words and numbers
    ├── study_reference.mjs        # Measures the pace of references and makes picture sheets
    ├── cover.mjs                  # Finds clear frames and builds the cover image
    ├── look.mjs                   # Previews and applies a look
    ├── build_cta.mjs              # Builds the name tag and animated action buttons
    ├── check_captions.mjs         # Caption length, timing, face and safe-area check
    └── check_export.mjs           # Final MP4 check: size, audio, loudness, last frame
```

---

## Credits & Acknowledgments

- **Author:** [Murali Sugumar](https://muralisugumar.com/)
- **Video Engine & Studio:** [HyperFrames](https://hyperframes.dev/) (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`)
- **Sound Effects Engine:** `earshot`
- **B-Roll Tooling:** `yt-dlp-broll`
- **Media Processing:** `FFmpeg` & `FFprobe`

---

## License

The bundled fonts keep their own SIL Open Font License, included in `assets/fonts/`. Everything else:

MIT License — Copyright (c) 2026 [Murali Sugumar](https://muralisugumar.com/). See [LICENSE](LICENSE) for details.
