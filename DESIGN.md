---
version: alpha
name: City Hot Takes
description: A black-void interview set with one warm light on the question. Loud condensed headlines, calm clean body text, a heat scale that gets hotter down the list.
colors:
  primary: "#FF4D1C"
  on-primary: "#131212"
  secondary: "#FFB020"
  neutral: "#131212"
  surface: "#1D1B1A"
  surface-raised: "#272423"
  outline: "rgba(255,255,255,0.12)"
  outline-strong: "rgba(255,255,255,0.22)"
  on-surface: "#F7F3EE"
  on-surface-muted: "#A69E97"
  error: "#FF7A6B"
  heat:
    1: "#FFD23F"
    2: "#FFA41B"
    3: "#FF6B1A"
    4: "#F0361D"
    5: "#C1121F"
typography:
  display-xl:
    fontFamily: Anton
    fontSize: 3.6rem
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: 0.005em
  display-md:
    fontFamily: Anton
    fontSize: 1.6rem
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: 0.01em
  wordmark:
    fontFamily: Anton
    fontSize: 1.1rem
    letterSpacing: 0.06em
  body-md:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.45
  label-caps:
    fontFamily: Inter
    fontSize: 0.7rem
    fontWeight: 700
    letterSpacing: 0.14em
  label-md:
    fontFamily: Inter
    fontSize: 0.95rem
    fontWeight: 600
rounded:
  sm: 10px
  md: 14px
  lg: 20px
  full: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 40px
motion:
  state-change:
    duration: 150ms
    timingFunction: ease-out
  surface-enter:
    duration: 260ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
components:
  button-primary:
    backgroundColor: "{colors.on-surface}"
    textColor: "{colors.neutral}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 52px
  button-accent:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 52px
  option-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 64px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: 20px
  city-switch:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 40px
  vote-badge:
    backgroundColor: "{colors.heat.1}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
  muted-text:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface-muted}"
  divider:
    backgroundColor: "{colors.outline}"
---

# City Hot Takes

## Overview

The set is a black void with one warm light aimed at the question. That is the whole trick borrowed from hot-wing interview shows: everything around the subject disappears, so the subject reads loud. The second influence is calm, modern SaaS marketing (Clay and its peers): lots of air, one clean body typeface, hairline borders instead of boxes, pill buttons with an arrow, and almost no decoration. Heat shows up only where it means something: the answer scale.

No show names, logos, wing imagery or host likeness anywhere.

## Why this direction

- **Research.** The Hot Ones wordmark is custom lettering, not a released font; Anton and Bebas Neue are the usual free stand-ins. Its set is a black curtain, a plain table and lighting tuned for faces. Clay's site is airy cream-or-dark canvases, one grotesk for body (Inter in most teardowns), rounded surfaces, and an arrow on every call to action.
- **Translation.** Charcoal background with a warm key light, not pitch black and not warm brown. Anton for display only. Inter for everything read or typed. One accent. Borders at 10% white. Glow is reserved for the chosen answer and the live dot.

## Colors

- **Neutral (#131212):** a soft charcoal, not pitch black, so the page reads as a lit room rather than a void. A warm radial key light at the top, a faint amber glow bottom-right, nothing else.
- **Surface (#1D1B1A) and raised (#272423):** cards and your own messages. They separate from the void by tone, not by shadow.
- **Outline (12% white, 22% on hover/focus):** hairlines everywhere, never a coloured border except on the chosen answer.
- **Primary flame (#FF4D1C):** actions that move you forward (Send, Save, Be in touch) and the selected tab. Text on it is black.
- **Heat scale (heat.1 to heat.5):** yellow to deep chili. Answer options are a lineup that gets hotter down the list. Badges, tally fills and option chips all take the option's heat colour, so a badge in the room matches its bar in the tally.
- **On-surface (#F5F2EE) and muted (#9A948E):** near-white and grey text. No warm tint on body text.

## Typography

- **Anton, uppercase, tight** for the question, section headlines and the wordmark. Sized with clamp so a question fills the width of a phone at two or three lines, like a lower-third caption.
- **Inter** for everything else, at 16px minimum in inputs so iOS does not zoom.
- **Label caps** (Inter 700, wide tracking, muted grey) for eyebrows such as "TORONTO · TODAY" and for badges.

## Layout

Single column, max 560px, 20px gutters, generous vertical rhythm (24px between sections, 40px above the question). Safe-area padding under the composer.

- **Header:** wordmark on the left, a pill city switcher on the right. The switcher shows the current city name with a chevron and opens a sheet listing every city with today's prompt beneath each.
- **Landing:** the visitor's city is chosen for them from their IP (Vercel geo headers) with a timezone fallback, then Toronto. The URL path (`/london`) still overrides. There is no separate city-picker page.

## Elevation and depth

Flat by default. Depth comes from tone steps and hairlines. The chosen answer, the live dot and a fresh match get a soft coloured glow; nothing else does.

## Shapes

Pills for buttons, tabs, badges and the switcher. 14px on inputs and options, 20px on cards. Heat chips are circles.

## Motion

150ms state changes, 260ms for sheets and new messages. Tally bars animate their width. The live dot pulses slowly. Reduced-motion turns all of it off.

## Voice

Short, local, a little cocky. "Defend your pick in one sentence." Privacy copy is plain: one-way taps are never revealed.

## Components

- **Option card:** surface, hairline, numbered heat chip left, label in label-md, arrow-right on the far right that lights up on hover. Selecting lights the border in that option's heat colour.
- **Tally bar:** raised track, heat-coloured fill, your pick outlined in white.
- **City switcher:** pill, city name + chevron, opens a bottom sheet of cities.
- **Composer:** sticky, dark input, flame Send pill with an arrow.

## Do's and Don'ts

- Do keep flame for actions only; heat colours are for answers.
- Do leave empty space. If a screen feels busy, remove a border before adding one.
- Don't go to pitch black; the charcoal plus the key light is what keeps the room inviting.
- Don't put white text on yellow or amber heat colours; use black.
- Don't reference any hot-sauce show by name, logo, wing imagery or host likeness.
