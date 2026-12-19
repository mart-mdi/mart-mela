# MART Mela — design system

Phase 1 is one locked screen: a photoreal key-art collage of the fest (GTA VI-style, our own lettering, no Rockstar assets), taped off by police lines until 17 Jan 2027.

## Composition

- One continuous scene, no panels or gutters. Two full-width bands of footage (top and bottom, feathered into each other) track slowly left at different speeds; every clip crossfades into the next, so the fest reads as one panorama drifting past.
- One grade over the whole scene: sunset soft-light wash, a dark well behind the title, lens falloff.
- MART MELA sits on top, on fire: white-hot gradient letters, with a flame copy behind them smeared upward by animated SVG noise, and embers rising on a canvas. Facts, countdown and "Locked down until the day" sit under it.
- Two police tapes cross the scene above and below the title; red/blue siren light sweeps over everything.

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

Twelve shots are muted looping video clips (public/video, Mixkit placeholders): poster frame first, clip loads only when on screen, fades in once playing, pauses off screen. Phones get lighter wheel/fire clips. Reduced motion or Save-Data keeps the posters.

The scene powers on like stadium lights, tapes slap in, the padlock rattles every few seconds. Ambient: bands track (150s / 190s per loop), stills breathe, flames lick, embers rise, tape text scrolls, sirens double-flash. Reduced motion: posters only, bands still, flames a static blur, no embers.

## Content rules

No event times. Photos are Unsplash placeholders listed in `public/photos/SOURCES.txt`; swap in MART's own by keeping the same file names.
