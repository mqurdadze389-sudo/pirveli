---
name: Pirveli (პირველი)
description: A calm, modern Georgian handmade-gift marketplace in swamp olive and warm sand, with soft rounded surfaces and woven threads moving through the first screen.
colors:
  olive: "#56663a"
  olive-deep: "#2f3a22"
  olive-soft: "#c8cfa6"
  sand: "#f4efe3"
  sand-deep: "#e9e0cc"
  sand-light: "#fbf8f1"
  foreground: "#262a1d"
  muted-foreground: "#66634f"
  border: "#e2d8c3"
  input: "#d8ccb3"
  ring: "#8c9a63"
  destructive: "#a8432c"
typography:
  display:
    fontFamily: "Google Sans, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Google Sans, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Google Sans, sans-serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Google Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Google Sans, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    letterSpacing: "0.01em"
rounded:
  sm: "0.45rem"
  md: "0.6rem"
  lg: "0.75rem"
  xl: "1.05rem"
  2xl: "1.35rem"
  3xl: "1.65rem"
  panel: "2rem"
  full: "9999px"
spacing:
  section: "5rem"
  card: "1rem"
  card-lg: "1.25rem"
  gap: "0.75rem"
components:
  button-primary:
    backgroundColor: "{colors.olive}"
    textColor: "{colors.sand-light}"
    rounded: "{rounded.full}"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.olive-deep}"
  button-hero:
    backgroundColor: "{colors.sand-light}"
    textColor: "{colors.olive-deep}"
    rounded: "{rounded.full}"
    padding: "0 24px"
    height: "48px"
  button-hero-hover:
    backgroundColor: "{colors.olive-soft}"
  button-outline:
    backgroundColor: "{colors.sand-light}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.full}"
    size: "44px"
  button-outline-hover:
    backgroundColor: "{colors.sand-deep}"
  chip:
    backgroundColor: "{colors.sand-light}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "44px"
  chip-active:
    backgroundColor: "{colors.olive}"
    textColor: "{colors.sand-light}"
  search-field:
    backgroundColor: "{colors.sand-light}"
    rounded: "{rounded.full}"
    height: "44px"
  product-card:
    backgroundColor: "{colors.sand-deep}"
    rounded: "{rounded.2xl}"
  info-card:
    backgroundColor: "{colors.sand-light}"
    rounded: "{rounded.2xl}"
    padding: "16px"
  maker-card:
    backgroundColor: "{colors.sand-light}"
    rounded: "{rounded.3xl}"
    padding: "20px"
  hero-panel:
    backgroundColor: "{colors.olive-deep}"
    textColor: "{colors.sand-light}"
    rounded: "{rounded.panel}"
---

# Design System: Pirveli (პირველი)

## Overview

**Creative North Star: "Olive Thread"**

A calm, modern shop of Georgian handmade goods. Swamp olive sits on warm sand; every surface is soft, rounded and edged with a light sand stroke rather than a dark line. The one moving thing is the makers' thread: in the deep olive hero panel, loose dashed threads flow and sway while pale olive light pools drift behind the headline, masked so they fade into the text instead of sitting beside it as a picture.

Type is Google Sans with its Georgian subset, set semibold with tight tracking in sentence case. Display lines are large and quiet; no capitals treatment, no condensed lettering. Colour arrives as olive fills on controls and as two big olive panels (the hero and the footer), with a soft olive wash for the seller pitch.

This system replaces the rejected two-ink "Georgian book cover" world: no cobalt, no vermilion, no hard ink rules, no square print corners.

Scope: the storefront (home, catalog, product, wishlist, cart, sell, info, 404). Auth and account pages are not yet in this system. The `.dark` block in `globals.css` is the unused shadcn default and is not part of it; there is no dark theme.

**Key Characteristics:**
- Olive and sand only; quiet tones are sand-derived, never neutral grey.
- Light sand strokes (#e2d8c3) on every bordered surface; never dark outlines.
- Generous rounding: cards 2xl and 3xl, big panels 2rem, buttons and chips full pill.
- Google Sans, semibold, tight tracking, sentence case.
- One animated hero backdrop that stops under reduced motion.
- Every tappable target at least 44px.

## Colors

Swamp olive on warm sand, with a soft olive for washes and highlights and a muted clay red reserved for errors.

### Primary
- **Swamp Olive** (#56663a): primary buttons, active chips and sort links, search submit, maker names above product titles, links, icon tints, gift-budget hover fill.
- **Deep Olive** (#2f3a22): the hero panel, the footer, the seller-pitch button and maker initial badges; hover state of olive controls; logo text on sand.
- **Soft Olive** (#c8cfa6): hero light pools and threads, hero primary button hover, trust icon discs (at 60%), the seller-pitch panel (at 60%), text selection.

### Neutral
- **Sand** (#f4efe3): page background.
- **Sand Deep** (#e9e0cc): image wells, skeletons, hover fills on sand controls.
- **Sand Light** (#fbf8f1): cards, popovers, search field, text on olive panels (at 70% to 80% for secondary text).
- **Olive Ink** (#262a1d): body text.
- **Muted** (#66634f): secondary text on sand.
- **Sand Stroke** (#e2d8c3): every border; **Input Stroke** (#d8ccb3) on form fields; **Ring** (#8c9a63) for focus.
- **Clay** (#a8432c): destructive and out-of-stock text only.

### Named Rules
**The Olive-and-Sand Rule.** The palette is olive and sand. No added hue, no neutral grey, no pure white or black. On olive panels, quiet text is sand-light at reduced opacity (70% to 80%), and strokes are sand-light at 15% to 30%.

**The Light Stroke Rule.** Borders are light: Sand Stroke on sand surfaces, translucent sand-light on olive. A dark outline anywhere is a defect.

## Typography

**Font:** Google Sans (Georgian and Latin subsets, via `next/font`), sans-serif fallback. One family for everything; hierarchy comes from size and weight, not from a second face.

### Hierarchy
- **Display** (600, 2.25rem phone, 3.75rem sm, 4.5rem xl, line-height 1.08, -0.025em): the hero headline only, balanced.
- **Headline** (600, 1.5rem phone, 1.875rem sm, -0.025em): section titles; the seller pitch steps up to 2.25rem.
- **Title** (600, 2.25rem phone, 3rem sm, -0.025em): product page h1.
- **Body** (400, 1rem, relaxed leading in descriptions, max-width prose): paragraphs; card titles at 0.875rem; prices semibold with tabular numerals.
- **Label** (500, 0.75rem, 0.01em, the `author` utility): footer column heads. Maker names above product titles use 0.75rem medium in olive.

### Named Rules
**The Sentence Case Rule.** All text is sentence case Mkhedruli. No CSS uppercase, no Mtavruli display treatment, no letter-spaced small caps.

## Layout

A centered page container (80rem max, 1rem side padding, 1.5rem from 40rem). Home sections are separated by 5rem (4rem before categories); cards and tiles sit on a 0.75rem gap, product grids and scroll rows on 1rem. The header is sticky, 3.5rem on phones and 4rem from 64rem, with the search field moving to its own row below 64rem. Category tiles swipe horizontally on phones and become a 4- then 8-column grid. The product page is a two-column grid from 64rem (fluid gallery, 28rem details). Breakpoints: 40rem, 64rem, 80rem.

## Elevation & Depth

Flat with tonal layering. Surfaces separate by sand-light cards on sand with a light stroke; popovers and sheets explicitly drop shadows (`shadow-none`). The only depth effects are the hero's blurred olive-soft and sand light pools, and the sticky header's translucent sand with backdrop blur.

**Shadow Vocabulary:** none.

### Named Rules
**The Soft Panel Rule.** Separate with a tone and a light stroke, never a shadow.

## Shapes

Generous, consistent rounding from a 0.75rem base. Image wells, info cards, trust cards, gift tiles and category tiles are 2xl (1.35rem); maker cards are 3xl (1.65rem); the hero panel and seller pitch are 2rem; the footer rounds its top corners at 2rem. Buttons, chips, sort links, the search field, its submit, icon buttons and skeleton title bars are full pills. Inner thumbnails in maker cards are xl. Borders are 1px.

### Named Rules
**The Rounded Rule.** No square corners on cards, image wells, buttons or chips. Small surfaces go pill, containers go 2xl or larger.

## Components

### Buttons
Calm pills.
- **Primary:** olive fill, sand-light text, full pill, 44px tall; hover deep olive; focus 3px ring (#8c9a63). Used for the product page cart button, which stays disabled (45% opacity, not-allowed cursor) with a note until checkout exists.
- **Hero primary:** sand-light fill, deep olive text, 48px, 24px padding, trailing arrow; hover soft olive.
- **Hero secondary:** transparent with a sand-light/30 stroke, 48px; hover sand-light/10.
- **Outline / icon:** sand-light (card) fill, sand stroke, 44px; hover sand-deep; disabled 35% opacity. Used for wishlist and scroll-row arrows.

### Chips
Category chips and sort links: 44px pill, 16px padding, 0.875rem text. Chips carry a sand stroke on sand-light; the current one fills olive with sand-light text and darkens to deep olive on hover. Sort links have no stroke; the current one fills olive.

### Cards
- **Product card:** square sand-deep image well (2xl), then maker name in olive, two-line title (underline on hover), semibold price. A 44px pill wishlist button floats top-right of the image.
- **Info card:** sand-light, sand stroke, 2xl, 16px or 20px padding (trust items, shipping box, personalization note).
- **Maker card:** sand-light, sand stroke, 3xl, a 44px deep olive initial disc, name, count, three 4:5 thumbnails (xl).
- **Gift budget tile:** sand-light, sand stroke, 2xl; hover floods olive with sand-light text.

### Inputs
Search field: 44px pill (40px from 64rem), sand-light fill, sand stroke, ring/60 focus-within; optional category picker on the left behind a stroke divider; 36px round olive submit, hover deep olive.

### Navigation
Sticky translucent sand header with the olive-deep wordmark, centered pill search, and 44px round icon buttons (hover sand-deep). Footer is a deep olive panel with rounded top, wordmark at 2.25rem, `author` column heads at sand-light/70, 44px-tall links.

### Signature: Hero Loom
A deep olive 2rem panel. Behind the text, 16 SVG threads (sand and soft olive, 1.25px to 2px, round caps, dashed) flow along their dash offset (14s to 30s) and sway 14px (9s); two blurred light pools drift (18s and 24s reversed). The SVG is masked to fade in from the left (from the top on phones) so it blends with the headline. All three animations are set to none under `prefers-reduced-motion: reduce`.

## Do's and Don'ts

### Do:
- **Do** use olive (#56663a) for actions and deep olive (#2f3a22) for big panels and hover states, on sand (#f4efe3) and sand-light (#fbf8f1) surfaces.
- **Do** edge surfaces with the light Sand Stroke (#e2d8c3), or sand-light at 15% to 30% on olive.
- **Do** round cards 2xl or 3xl, big panels 2rem, and buttons, chips and fields as full pills.
- **Do** set headings in Google Sans 600 with -0.025em tracking, sentence case.
- **Do** give every tappable control at least 44px (`min-h-11`, `size-11`, `h-11`).
- **Do** stop every looping animation under `prefers-reduced-motion: reduce`.
- **Do** keep the cart button visible but disabled, with its explanatory note, until checkout ships.

### Don't:
- **Don't** add a hue beyond olive and sand; clay (#a8432c) is for errors only.
- **Don't** use dark or heavy outlines, or borders thicker than 1px.
- **Don't** use square corners on cards, wells, buttons or chips.
- **Don't** use drop shadows; separate with tone and a light stroke.
- **Don't** use uppercase, Mtavruli display lines or eyebrow labels above headlines.
- **Don't** add a second typeface.
