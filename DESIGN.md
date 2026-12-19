# MART Mela — design system

Phase 1 is one locked screen: a photoreal key-art collage of the fest (GTA VI-style, our own lettering, no Rockstar assets), taped off by police lines until 17 Jan 2027.

## Composition

- Full-viewport grid of photo panels with thin black gutters (7 x 4 on desktop, 3 x 6 on phones). The logo panel sits in the middle; every other panel is one event.
- Panels: real photos, labelled bottom-left in Barlow Condensed caps. Some carry a red "SEALED" stamp.
- Three police tapes cross the whole collage; red/blue siren light sweeps over everything; a vignette sits on top.

## Photo grade

`saturate(1.28) contrast(1.14) brightness(0.86)` on each photo, then a soft-light sunset wash (orange top, magenta middle, teal-blue shadow), then a lens falloff that darkens edges and the bottom. Every new photo goes through the same panel so the set stays consistent.

## Colour

| Token | Hex | Role |
|---|---|---|
| `--black` | #07050c | gutters, page ground |
| `--sun-1/2/3`, `--sea` | #ffc46b, #ff6a88, #b06bff, #3fd2ff | the MELA wordmark gradient and logo-panel glow only |
| `--tape` | #ffd52e | police tape |
| `--stamp` | #ff3348 | SEALED stamps |
| `--chalk` / `--chalk-dim` | #fff6ec / #e6d7e8 | text |

## Type

- Big Shoulders Display 900: wordmark, stamps, tape; 700 for countdown digits (tabular).
- Barlow Condensed 600: labels, facts, units (tracked caps).
- Barlow 400: the one sentence of copy.

## Motion

Twelve panels are muted looping video clips (public/video, Mixkit placeholders): poster frame first, clip loads only when on screen, fades in once playing, pauses off screen. Phones get lighter wheel/fire clips. Reduced motion or Save-Data keeps the posters.

Panels power on in sequence (dim to full, never hidden), tapes slap in, stamps thunk down, the padlock rattles every few seconds. Ambient: each photo drifts slowly in its own direction, tape text scrolls, sirens double-flash. Reduced motion: everything still, sirens at a faint steady glow.

## Content rules

No event times. Photos are Unsplash placeholders listed in `public/photos/SOURCES.txt`; swap in MART's own by keeping the same file names.
