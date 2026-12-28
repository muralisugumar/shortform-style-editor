# Edit From a Reference

The user is not limited to the six styles or seven looks. They can give videos or pictures they like, and the edit follows that style with their own content.

## 1. Find the references

- Use files or folders the user names. Otherwise look beside the raw video for a folder called `reference` or something close to it (`references`, `ref`, or a misspelling).
- If the folder has files, say what is in it and ask whether to use them. If there are many, ask for the one to three that matter most.
- If the user wants a reference but has no folder, ask them to create `reference/` beside the video and put the files there. Links are not enough. Do not download other people's videos for this unless the user has permission to.

```bash
node $SKILL/scripts/study_reference.mjs reference --out work/reference
```

It measures the pace and saves picture sheets: the opening 3 seconds, the first half and the second half. **Look at every sheet.** The numbers count hard cuts only, so check the sheets for zooms, slides and graphics. You cannot hear the reference, so ask the user what they like about its music and sound.

## 2. Write the style card

Save `work/reference/style-card.md` and show it to the user as a short table:

| Part | What the reference does | What we will do |
| :--- | :--- | :--- |
| Pace | Seconds per shot, first cut | |
| Opening | How the first 3 seconds grab attention | |
| Layout | Where the speaker, text and pictures sit | |
| Captions | Size, weight, colour, card or no card, words at a time | |
| Colours and font | Main colour, accent, closest font | |
| Graphics | Kinds, and how often they appear | |
| Movement | Zooms, transitions, effects | |
| Ending | How it closes | |

- Describe only what you can see. Write "not sure" instead of guessing.
- If references disagree, list the differences and ask which to follow for each part. Do not blend them silently.
- Ask what they like most about it. Often it is one thing, such as the captions, and the rest can stay as it is.

**Wait for approval.** The approved card replaces the matched style from Step 2. A look from [looks.md](looks.md) is still used if the user prefers one for a part.

## 3. Turn it into the edit

- **Colours and font:** the nearest look with `--accent` and `--font` keeps the captions, buttons, graphics and cover matching. If none is close, build custom styles with the same classes and a font the user is allowed to use.
- **Layout, graphics and movement:** use the ready tools where they fit. Build the rest as custom HyperFrames scenes.
- **Pace:** follow the reference's rhythm, but cut on the user's own words and pauses.
- **These rules still apply:** safe zones, caption length, one key word, a clear face, and the final checks. If the reference breaks one, such as captions under the app's buttons, say so and use the safe version.

## 4. Take the style, not the content

Pace, layout, colour mood, kinds of graphics and ways of opening a video are fine to learn from. Never copy the reference's footage, music, script, logo, name, characters, or a signature design that would make viewers think it is that creator's video. If the user asks for that, explain it in one line and offer an original version with the same feel.
