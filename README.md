# Shortform Style Editor

An interactive AI agent skill for turning raw vertical talking-head videos into polished **9:16 short-form explainers** (Reels / Shorts).

It transcribes your footage in English or Tamil, cuts pauses with your approval, follows one of **6 proven creator editing styles** or your own reference, and presents an **editable plan** (colors, captions, camera motions, B&W shock beats, SFX cues, and a stock video/image shopping list with exact aspect ratios), sources or generates the assets, generates **earshot** SFX, builds a **HyperFrames** project, opens the live preview for final tweaks, and exports the final MP4 with a cover image and post caption. You choose the look, motion graphics, name tag and buttons while editing, and the agent tells you honestly when a choice will hurt the video.

---

## Created By

**Murali Sugumar**
Website: [https://muralisugumar.com/](https://muralisugumar.com/)

---

## Quick Start

1. Install [Node.js 22+](https://nodejs.org) and [Git](https://git-scm.com/downloads). On a Mac, also install [Homebrew](https://brew.sh).
2. Run one command. It asks before each install, adds only what is missing, and connects the skill to your AI agent:
   ```bash
   npx github:muralisugumar/shortform-style-editor
   ```
3. When it says `ALL_READY=true`, restart your agent, open your video folder and say:
   ```text
   Edit my-video.mp4 using shortform-style-editor
   ```

**[Full setup guide](SETUP.md)**, with steps for each AI agent, fixes for common problems, and a message you can paste to let your AI do the setup.

---

## Works With

Any AI agent that can **run commands on your computer** and **look at pictures**. It follows the open Agent Skills format (`SKILL.md`).

| Tool | After the setup command |
| :--- | :--- |
| Claude Code | Connected for you |
| Codex, Gemini CLI, Antigravity, Cursor | They read the shared folder, `~/.agents/skills/` |
| Other agents that run commands | Point them to `~/.agents/skills/shortform-style-editor/SKILL.md` |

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

## What Gets Installed

| Tool | Used for |
| :--- | :--- |
| **FFmpeg 5.1+** | Cutting and exporting video |
| **HyperFrames** skills (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`) | Captions, animation, preview and export |
| **earshot** (skill and tool, needs Python 3.10+) | Sound effects |
| **`image`** and **`yt-dlp-broll`** (optional, not installed by the setup) | AI images and B-roll. Without them, drop your own files into `assets/` |

Check your setup at any time, without changing anything:

```bash
node ~/.agents/skills/shortform-style-editor/scripts/setup.mjs --check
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
├── SETUP.md                       # Setup guide for every AI agent
├── package.json                   # Lets the setup run with one command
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
    ├── setup.mjs                  # Installs, connects and checks everything
    ├── check_dependencies.sh      # Shortcut for the setup check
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
