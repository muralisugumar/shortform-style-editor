# Looks & Themes

Fonts, highlight colours and the dark or light theme for the hook banner, captions and buttons. `assets/looks.json` holds the values and `scripts/look.mjs` applies them. Every look works in English and Tamil, alone or mixed in one line, and the fonts ship with the skill.

**Other scripts** (Hindi, Telugu, Arabic and so on) fall back to a font on the user's computer, so the text shows but the style is plainer. Tell the user, check the preview for empty boxes, and suggest a font for that script.

## 1. Let the user choose from their own video

1. Take a clear frame where the speaker's face is visible:
   ```bash
   ffmpeg -v error -y -ss <seconds> -i <video> -frames:v 1 work/frame.jpg
   ```
2. Pick 2-3 looks that suit the topic (`node $SKILL/scripts/look.mjs list`). Say which one you recommend and why.
3. Build the preview with the real hook and a real caption. Put `*` around the key word:
   ```bash
   node $SKILL/scripts/look.mjs preview --frame work/frame.jpg --looks 1,2,6 --theme both \
     --hook "<line one>|<line two>" --caption "<words> *<key word>* <words>" --out work/looks.html
   ```
4. Open `work/looks.html` in the browser for the user and wait. They answer with a number and theme, such as "2 dark".

They can also mix ("look 2 with the font from 3" is `--look 2 --font 3`), give their own colour (`--accent "#112233"`), or ask to see all seven. If they prefer the original colours of the editing style (red or yellow pill, white or yellow captions), use those and skip this file.

| # | Look | Key word | Suits |
| :--- | :--- | :--- | :--- |
| 1 | Champagne | Gold text | Finance, real estate, business |
| 2 | Soft Butter | Pale yellow text | Tech, tutorials, productivity |
| 3 | Editorial | Rose clay text, serif font | Stories, lifestyle, personal brand |
| 4 | Deep Ruby | Dark red box | Warnings, scams, strong opinions |
| 5 | Deep Orange | Orange box, white text | Offers, alerts, high energy |
| 6 | Bright Blue | Blue box | Tech, apps, how-to |
| 7 | Four Colour | Four-colour underline | Lists, comparisons, launches |

| Theme | Result | Use on |
| :--- | :--- | :--- |
| `dark` | Cream text on a dark card | Any video |
| `light` | Dark text on a white card | Any video |
| `clear` | Cream text with a shadow, no card | Dark footage only. Show it with `--theme all`, and never pick it when the speaker's clothes, skin or wall behind the text is light |

## 2. Apply the choice

```bash
node $SKILL/scripts/look.mjs apply --look 2 --theme dark --project <hyperframes project> --out work/look.json
```

This copies the fonts into the project and writes `work/look.css` and `work/look.json`.

- Paste `work/look.css` into the `<style>` of every composition that shows the hook or captions, inside its `<template>`.
- Use its classes: `look-hook` and `look-pill` for the two hook lines, `look-cap` for a caption, `look-key` for the key word.
- Animate a wrapper around these elements, not the elements themselves. Position the wrapper, using the safe zones in [style-archetypes.md](style-archetypes.md).
- Shrink a long caption until it is at most `820px` wide, so it stays clear of the buttons on the right. If it falls below `44px`, split it into two captions.
- For buttons and the name tag, set `"look": "work/look.json"` in `work/cta.json`.
- The chosen look replaces the banner and caption colours named in the editing style. Everything else in the style stays.

## 3. Key word rule

- Highlight at most **one** word or number per caption: a price, number, name, or the word that carries the meaning.
- Skip the highlight when no word stands out. About half of the captions is plenty.
- Use one look for the whole video. Never mix accent colours.
