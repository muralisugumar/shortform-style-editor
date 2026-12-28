# Setup Guide

Three steps, about 10 minutes on most connections. You do this once.

## Step 1: Install two free programs

| Program | Where | Why |
| :--- | :--- | :--- |
| **Node.js 22 or newer** | [nodejs.org](https://nodejs.org) | Runs the video tools |
| **Git** | [git-scm.com](https://git-scm.com/downloads) | Downloads the skill |

On a Mac, also install [Homebrew](https://brew.sh), so the setup can add FFmpeg for you.

## Step 2: Run one command

Open **Terminal** (Mac, Linux) or **PowerShell** (Windows), paste this and press Enter:

```bash
npx github:muralisugumar/shortform-style-editor
```

It asks before each install. It adds only what is missing, connects the skill to your AI agent, and checks everything. You are ready when you see:

```text
ALL_READY=true
```

**Prefer to let your AI do it?** Paste this into your agent instead:

```text
Set up this skill for me: https://github.com/muralisugumar/shortform-style-editor
Read SETUP.md, tell me what you will install, and wait for my yes.
Then run: npx -y github:muralisugumar/shortform-style-editor --yes
Show me the result, and help me fix anything marked [MISS].
```

## Step 3: Restart your AI agent and try it

Close and reopen your agent, then open the folder that has your video.

| Agent | How to check it is there | How to start |
| :--- | :--- | :--- |
| **Claude Code** | Type `/skills` | `/shortform-style-editor edit my-video.mp4` |
| **Codex** | Type `/skills` | `$shortform-style-editor edit my-video.mp4` |
| **Antigravity** | Type `/` and look for the name | `/shortform-style-editor edit my-video.mp4` |
| **Gemini CLI, Cursor and others** | Ask: *"Which skills do you have?"* | *"Edit my-video.mp4 using shortform-style-editor"* |

If a command does not work in your agent, the last sentence works in all of them.

**Your agent does not support skills?** If it can run commands on your computer, say: *"Read ~/.agents/skills/shortform-style-editor/SKILL.md and follow it to edit my-video.mp4."*

**ChatGPT, Gemini or Claude in a browser or on a phone** cannot edit your videos, because they cannot run programs on your computer. Use one of the agents above.

---

## If something goes wrong

| You see | Do this |
| :--- | :--- |
| `npx: command not found` | Install Node.js, then open a new terminal |
| `git: command not found`, or an error that mentions git | Install Git, then open a new terminal |
| `[MISS] FFmpeg` | Mac: `brew install ffmpeg`. Windows: `winget install --id Gyan.FFmpeg -e`. Linux: use your package manager |
| `[MISS] earshot` | Install Python 3.10 or newer from [python.org](https://www.python.org/downloads/), then run Step 2 again |
| `[MISS] skill: ...` | Run Step 2 again and answer yes |
| Something was installed but still shows `[MISS]` | Open a new terminal and run Step 2 again |
| The agent cannot find the skill | Restart it. If that does not help, use the sentence under "does not support skills" |

It is safe to run Step 2 as often as you like. It never replaces what you already have.

## Update later

```bash
npx skills update -g
```

## Good to know

- The first video takes longer, because a speech model is downloaded (about 0.5 GB for English, 1.5 GB for other languages).
- Your video stays on your computer. Your agent sends the text and the still pictures it looks at to its AI service.
- Skills run commands on your computer. Install only ones you trust. You can read every file of this one before you run it.
