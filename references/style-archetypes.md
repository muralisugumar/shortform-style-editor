# Style Archetypes & Micro-Detail Reference

All 6 archetypes share a **9:16 vertical (`1080×1920` or `2160×3840`)** layout grammar designed for short-form talking-head + motion-graphic explainers (30–55s).

---

## Shared Screen Geometry (Safe Zones)

| Zone | Vertical Band | What Lives Here |
| :--- | :--- | :--- |
| **Top Zone** | `0% – 18%` | Hook headline (white line 1 + bold red or yellow pill line 2) and concept badges (`"FREE"`, `Zero Price Effect`, `Default Bias`). |
| **Upper-Middle Zone** | `15% – 48%` | Floating proof: side-by-side comparison cards, framed PiP B-roll/UI mockups, gauges, icon grids, or over-shoulder product PNGs. **Never cover the presenter's face.** |
| **Lower-Middle / Bottom** | `40% – 100%` | Presenter anchor (head/eyes at `42%–50%` from top) + **burned-in captions** at `56%–64%` height (2–5 words per beat, centered, dark drop-shadow/outline). |
| **Persistent CTA Pin** | `60.5% – 65%` | While it is on screen, captions use one line at `55%–59.5%` so the two never touch. Optional pinned line (e.g., `Comment "Nuke" for the full video link.`) or hook-phase subscribe pill (`Nuke it | Subscribe`). |

**Colours and fonts:** if the user chose a look from [looks.md](looks.md), it replaces the hook banner and caption colours listed for each style below. Charts, lists, comparisons and flows use the ready graphics in [graphics.md](graphics.md).

**Caption safe area (Instagram and YouTube buttons):**
- The bottom edge of captions and the CTA pin never goes below `65%` (`y 1248` on a 1920 px frame, `y 2496` on 3840). Below that, the app's own caption and buttons cover the text.
- Keep captions at least `6%` from the left and right edges.
- Captions never cover the face and never go below `65%`.

**Which layout fits (measure the head from hair to chin on a 1920 px tall frame):**

| Head position | Captions | Motion graphics |
| :--- | :--- | :--- |
| Hair at `690` or lower, chin at `1060` or higher (waist-up shot) | Normal, `56%–64%` | Cards above the head |
| Chin at `1060` or higher, hair above `690` (close shot) | Normal, `56%–64%` | Full screen |
| Chin below `1060` | First raise or zoom the A-roll until the chin is at `1060`. If that crops the head or looks blurry, put captions just above the hair | Full screen, with captions back at `56%–64%` while the graphic hides the speaker (`"face": false`) |

Tell the user which row their video is in, and say that a waist-up shot with the head near the middle gives the most room.
- The background video still fills the whole frame. These limits are for text only.

---

## Universal Micro-Rules

- **Pacing:** 2–4 second visual beats; alternate between A-roll, A-roll + upper-third graphic, and full-screen motion graphic/B-roll.
- **Camera Motion:**
  - Subtle A-roll punch-in (`scale 1.0 → 1.08`) on emphasis lines.
  - Slow Ken Burns zoom/pan on still photos.
  - In-place background blur (`filter: blur()`) on A-roll when foreground gauges/grids appear.
  - Horizontal swipe/pan when moving between physical locations.
- **Black & White (Desaturation) Triggers (`grayscale(1)`):**
  - Snap to B&W **only** on shock/scam reveals (*"it's a fake shoe"*) or helplessness/trap beats (*"it will never end"*). Snap back to color on the solution/next chapter.
- **Transitions:**
  - 2–3 frame **white flash** between A-roll and legal/major section shifts.
  - **Whip-pan / horizontal swipe** between contrasting locations or cards.
  - **Object shatter** or **flying cash** VFX on dramatic hook claims.

---

## The 6 Content Types & Editing Styles

### 1. Behavioral Comparison (*Split-Card & Retail UI Explainer*)
- **Best for:** "A vs B — which wins?", consumer psychology, pricing tricks.
- **Hook Banner:** White text + **Red Pill** (`Test your` / `Business IQ!`).
- **Captions:** White sans-serif with dark outline.
- **Signature Visuals:**
  - Side-by-side white-bordered square/portrait cards (`1:1` or `4:5`) in the upper third for the presenter to point at.
  - Expert/study B-roll with **red dashed circular icon badges** (`Brain` vs `Heart`).
  - Retail store photos with live-updating price tags (`₹999 → ₹499`) and color-glow highlights.
  - Red-bordered `16:9` top PiP cards cycling through stock/charts/packaging.
- **BGM Mood:** Upbeat, curious rhythmic underscore.

### 2. Investigative Exposé (*Dual-Host Documentary + B&W Tension Hits*)
- **Best for:** Scams, dark patterns, consumer warnings, high-stakes exposés funneling to YouTube.
- **Hook Banner:** White text + **Red Pill** (`Loan Apps` / `Run a Mafia`).
- **Captions:** White sans-serif + persistent `Comment "<Keyword>" for the full video link.` pinned at `60.5%–65%`.
- **Signature Visuals:**
  - Dual-host A-roll cuts in the same studio.
  - Big bold animated stat counter (`₹6,607 → ₹9,786`) + colorful **speedometer arc gauge** (`CIBIL Score`) over blurred A-roll.
  - Dark tilted **3D checklist** (`#01`, `#02`, `#03`) with a giant 3D white cursor/arrow.
  - Dramatic street/actor B-roll (`16:9` PiP or full-screen) snapping to **B&W** on trap/despair lines + phone screen UI mockup.
  - Full-screen white **YouTube End-Card** (`Watch Full Video On YouTube` + thumbnail + keyword CTA).
- **BGM Mood:** Dark, pulsing suspense bed.

### 3. Field-Tested Hack (*Outdoor A-Roll + Vlog Proof Montage*)
- **Best for:** Travel/money-saving hacks, "we tested this in real life" teasers funneling to YouTube.
- **Hook Banner:** White text + **Yellow Pill** (`Pay Less` / `For Flights`).
- **Captions:** White sans-serif.
- **Signature Visuals:**
  - Casual outdoor seated A-roll (e.g., park/grass with laptop & handheld mic).
  - Floating browser/app UI mockup (`16:9`) highlighting a price jump (`₹15,222 → ₹17,298`).
  - Fast-paced real-world **vlog B-roll montage** (`9:16` vertical clips: terminal, plane, wing, cabin aisle).
  - Floating YouTube comparison thumbnail (`BEFORE` vs `AFTER`) + animated comment CTA pill + white **YouTube End-Card**.
- **BGM Mood:** Light, casual travel-vlog groove.

### 4. Retail Myth-Buster (*E-Commerce UI + Supply-Chain Flow Diagram*)
- **Best for:** Debunking common shopping/brand myths, explaining hidden manufacturing tiers.
- **Hook Banner:** White text + **Yellow Pill** (`Big Brands` / `Scamming Us`).
- **Captions:** Bright yellow sans-serif with dark shadow (plus yellow italic floating labels).
- **Signature Visuals:**
  - E-commerce product page UI with red strikethrough (`₹6,000` → `₹2,000`, `67% OFF`).
  - **B&W freeze/desaturate hit** on the truth-bomb line (*"it's a fake shoe"*).
  - Dimmed store interior with floating product cards, horizontal swipe pan, and kinetic acronym reveal (`MFO – Made For Outlet`).
  - Light-gray grid paper **flow diagram** animating products moving from `Factory` → `Factory Outlet`.
  - Side-by-side knockoff comparison cards + direct engagement CTA (`comment & share`, no YouTube end-card).
- **BGM Mood:** Upbeat, investigative/energetic beat.

### 5. Surprising Connection (*Blueprint & Motion-Graphic Tech Explainer*)
- **Best for:** "What does Brand A have to do with Tech B?", hidden B2B supply chains, business lessons.
- **Hook Banner:** White text + **Yellow Pill** (`Ai Needs` / `Ajinomoto?`).
- **Captions:** Bright yellow sans-serif with dark shadow.
- **Signature Visuals:**
  - Product PNG hook with **shatter VFX** + circular progress ring (`19% → 95%`) + `Subscribe` pill.
  - Top-down desk & technical **blueprint schematic** drawing in, dark map highlight (country flag), and **2D thermal/mechanism diagram** (heat thermometer + protective sheet sliding in).
  - Donut ring morphing from globe → wafer/material → brand logo.
  - Top-down product photography with **red dashed circle + curved dashed connector** zooming into a molecular/detail diagram.
- **BGM Mood:** Crisp, tech-curious electronic pulse.

### 6. Big-Tech Deal Breakdown (*Prop-Driven A-Roll + Data Charts & Case-File Aesthetic*)
- **Best for:** Billion-dollar B2B deals, marketing principles (`Default Bias`), antitrust/legal stories.
- **Hook Banner:** White text + **Yellow Pill** (`Google Pays` / `$20 Billion to Apple`).
- **Captions:** Bright yellow sans-serif with dark shadow.
- **Signature Visuals:**
  - Presenter holding a physical prop (e.g., iPhone) with floating app icons and **flying dollar bills** VFX.
  - Data visualizations: **12-person icon grid** (`88% → 95%`), animated **vertical bar chart** on pure black, and **donut ring** (`35%`).
  - Legal/desk aesthetic: signed contract paper (crossing out competitor logo for target brand) with gavel/scales, plus a manila **`ILLEGAL MONOPOLY`** case-file folder + 2-frame white flash transitions.
- **BGM Mood:** Confident, rhythmic business-explainer groove.
