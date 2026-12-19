# MART Mela — design system

Phase 1 is one locked screen: a photoreal key-art collage of the fest (GTA VI-style, our own lettering, no Rockstar assets), taped off by police lines until 17 Jan 2027.

## Composition

- One frame holds the whole fest: three bands of footage (about 12 events visible at once), feathered into each other and drifting slowly (top and bottom left, middle right) under one grade.
- A helicopter searchlight roams the scene (follows the cursor on desktop). The surveillance layer is two bars only: top = live feed label + threat level (four of five stars lit, flashing together); bottom = live IST clock + lock line.
- MART MELA burns on top: WebGL shader draws the letters as molten metal and grows flames off them (mask of the DOM title, noise sampled below each pixel). Fallback without WebGL: CSS gradient letters + SVG-noise flame copy. Embers rise on a canvas.
- Two police tapes cross in an X behind the title (sealed door); they flutter and twang when poked. Under the title: date + venue, then the countdown as big rolling drums.

## Opening (about 3.5s, CSS timeline)

Radio call types in ("All units — MDI Gurgaon — seal it off"), the scene powers on with a flicker, tapes slam in one by one, a red LOCKDOWN stamp hits with a screen shake and fades, the title ignites, then the facts, countdown and stars arrive.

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
