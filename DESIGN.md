---
version: alpha
name: City Hot Takes
description: Late-night hot-sauce-interview energy for a daily city debate. Dark, smoky surfaces, a five-step heat scale, loud condensed headlines.
colors:
  primary: "#FF5A1F"
  on-primary: "#140A05"
  secondary: "#FFB627"
  tertiary: "#F0361D"
  neutral: "#0E0B0A"
  surface: "#1A1412"
  surface-raised: "#241B18"
  outline: "#3A2C27"
  on-surface: "#FFF4EA"
  on-surface-muted: "#B8A49A"
  error: "#FF8A7A"
  heat:
    1: "#FFD23F"
    2: "#FFA41B"
    3: "#FF6B1A"
    4: "#F0361D"
    5: "#B5121B"
typography:
  headline-display:
    fontFamily: Anton
    fontSize: 2.4rem
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: 0.01em
  headline-md:
    fontFamily: Anton
    fontSize: 1.35rem
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: 0.02em
  body-md:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.45
  body-sm:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4
  label-caps:
    fontFamily: Inter
    fontSize: 0.72rem
    fontWeight: 800
    letterSpacing: 0.12em
  label-md:
    fontFamily: Inter
    fontSize: 0.9rem
    fontWeight: 700
rounded:
  sm: 8px
  md: 12px
  lg: 18px
  full: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
motion:
  state-change:
    duration: 160ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 50px
  option-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    height: 60px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: 16px
  message-mine:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
  vote-badge:
    backgroundColor: "{colors.heat.1}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
  vote-badge-heat-2:
    backgroundColor: "{colors.heat.2}"
    textColor: "{colors.on-primary}"
  vote-badge-heat-3:
    backgroundColor: "{colors.heat.3}"
    textColor: "{colors.on-primary}"
  vote-badge-heat-4:
    backgroundColor: "{colors.heat.4}"
    textColor: "{colors.on-primary}"
  vote-badge-heat-5:
    backgroundColor: "{colors.heat.5}"
    textColor: "{colors.on-surface}"
  error-text:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.error}"
  accent-text:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
  hot-text:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.tertiary}"
  muted-text:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface-muted}"
  divider:
    backgroundColor: "{colors.outline}"
---

# City Hot Takes

## Overview

A daily city debate styled like a late-night hot-sauce interview set: a dark, smoky room, a lineup of sauces getting hotter, and big loud captions. The mood is playful heat, not danger. It borrows the energy of hot-wing interview shows only; it uses no show names, logos, characters or artwork.

Every screen should feel like a phone held up in a dim bar: dark background, glowing accents, thumb-sized targets.

## Colors

- **Neutral (#0E0B0A):** smoky black page background, with a faint warm radial glow behind the top of the page.
- **Surface (#1A1412) and Surface raised (#241B18):** cards and your own messages.
- **Primary flame (#FF5A1F):** the one action color: Send, Save, active tab, "Be in touch". Text on it is near-black (#140A05) for contrast.
- **Heat scale (heat.1 to heat.5):** yellow, amber, orange, red, deep chili. Answer options are a lineup that gets hotter down the list: option 1 is heat.1, the last option is heat.5. Vote badges, tally bars and option chips all use the option's heat color, so a badge in the room matches the bar in the tally.
- **On-surface (#FFF4EA) and muted (#B8A49A):** warm off-white text and secondary text.

## Typography

- **Anton** for headlines and the question prompt, set in uppercase. Condensed and loud, like a caption on a TV lower third.
- **Inter** for everything people read or type: messages, hints, forms.
- **Label caps** (Inter 800, wide tracking) for eyebrows such as "TODAY'S HOT TAKE" and for badges.

## Layout

Single column, max 520px, 16px gutters, safe-area padding at the bottom for the composer. Vertical rhythm uses the 4/8/12/16/24 spacing scale. Tap targets are at least 44px tall; options are 60px.

## Elevation & Depth

Depth comes from light, not shadows: surfaces are slightly lighter than the background, and the primary or heat color glows softly (a colored box-shadow at low opacity) on the chosen option and the live dot.

## Shapes

Generous rounding: 18px on cards and options, 12px on inputs and buttons, full pills for badges, tabs and the "Be in touch" chip. Heat chips are circles.

## Motion & Micro-interaction

Short and snappy: 160ms state changes, 240ms for new messages and sheets sliding in. Tally bars animate their width. The live dot pulses slowly. Respect reduced-motion settings.

## Voice & Content Strategy

Short, punchy, local. Questions are opinions people will defend. Microcopy is direct: "Defend your pick in one sentence." Privacy copy is plain and reassuring: one-way taps are never revealed.

## Components

- **Option card:** surface background, numbered heat chip on the left in the option's heat color, label in label-md. Pressing lights the border in that heat color.
- **Tally bar:** surface-raised track; the fill uses the option's heat color; your pick is outlined in primary.
- **Vote badge:** pill in the voter's option heat color with near-black text (white on heat.5).
- **Composer:** sticky at the bottom, dark input with a flame Send button.

## Do's and Don'ts

- Do keep the flame primary for actions only; heat colors are for answers.
- Do keep body text in Inter at 16px or larger in inputs, so iOS doesn't zoom.
- Don't use any hot-sauce show's logo, name, wing imagery or host likeness.
- Don't put white text on yellow or amber heat colors; use near-black.
