# MART Mela — design system

Phase 1 is one locked screen: a photoreal key-art collage of the fest (GTA VI-style, our own lettering, no Rockstar assets), taped off by police lines until 16 Jan 2027.

## Composition

- One still frame holds the whole fest: 11 tiles of footage (6 on phones), every edge feathered into its neighbours so it reads as one scene, under one plain-alpha grade. Only the footage moves, plus one slow push on the whole frame and a light sweep every ~11s.
- The surveillance layer is two bars only: top = live feed label + threat level (four of five stars lit, flashing together); bottom = live IST clock + lock line.
- MART MELA burns on top: WebGL shader draws the letters as molten metal and grows flames off them (mask of the DOM title, noise sampled below each pixel). Fallback without WebGL: CSS gradient letters + SVG-noise flame copy. Embers rise on a canvas.
- Police tape is printed plastic (light curl, crease lines, black rules, hazard hatching, a rolling sheen), not a ticker. One strip runs behind the title, one across the front of it, cutting the lower edge of the letters; both twang when poked. The title is crisp gradient lettering (white-hot base to red crown) with WebGL flames behind it. Under the title: date + venue, then the countdown as big rolling drums.

## Opening (about 3.5s, CSS timeline)

Radio call types in ("All units — MDI Gurgaon — seal it off"), the scene powers on with a flicker, the back tape slams in, a red LOCKDOWN stamp hits with a screen shake and fades, the title ignites with a warm flash, the front tape whips across it, then the facts, countdown and stars arrive.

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

The scene powers on like stadium lights, tapes slap in, the padlock rattles every few seconds. Play: Poke the tape four times within 4s and the fifth wanted star lights red with a NICE TRY / Still locked till 16.01.27 stamp. A news crawl along the bottom lists every event inside the tape (no times). The title is extruded: a dark block stepped down behind the gradient face.

Trailer cuts: every ~13s the screen punches into three events in a row (1280px stills in public/cuts, pushed in with a white hit), each with a giant yellow skewed title card and an outlined echo, then snaps back. Overlays: film grain, warm light leaks at two corners, an anamorphic lens streak on ignition, countdown in dark cards with yellow tape-coloured tops. Depth: on desktop the layers slide against each other with the mouse (scene back, title and front tape forward). Fire: catches left to right, taller tongues, smoke wisps above, a white-hot flicker inside the letters. Ambient: slow frame push, light sweep, two fairground spotlights swinging up from below, strings of chasing bulbs across the top, camera flashes popping in the footage out of step, fireworks bursting either side of the title every few seconds, flames lick, embers rise, the title's glow breathes and a cyan/magenta broadcast glitch splits it every ~9s, the seconds flash as they change, tape sheen and flutter, sirens double-flash. Performance budget: at most 11 clips decoding (6 on phones), staggered start, no filters or blend modes on footage, fire canvas at 0.7x resolution. Reduced motion: posters only, flames a static blur, no embers.

## Content rules

No event times. Photos are Unsplash placeholders listed in `public/photos/SOURCES.txt`; swap in MART's own by keeping the same file names.

## Tabs and pages

Five hash-routed tabs in `src/Site.tsx`: one bar at the bottom of every screen, built as a lit fairground sign (`src/components/Marquee.tsx`): each tab is a backlit window with real footage behind red lacquer; a brass rail of bulbs arches up over the tab you are on, slides with you, and that window plays its clip, two tabs either side (About, Events | Sponsors, Register). The active tab is a torn strip of tape. Tabs slide over each other from their own side with a strip of tape on the leading edge (View Transitions; a plain swap without them or with reduced motion).
- Home on phones has its own composition: four full-width clips stacked top to bottom, title in two lines, front tape under MELA, countdown across the full width, two buttons. No crawl or bottom bar. The opening plays once per visit.
- Fire belongs to Home alone. Every other tab is another corner of the same fairground (`src/components/Scene.tsx`: two live clips, bulbs, sirens, tape) with its own sign: neon on About, a giant printed tape on Events, a lit billboard on Sponsors, LOCKED sprayed on the shutter on Register. Sign and words share one left margin at the bottom, and nothing crosses the letters, so the footage above stays clear.
- Events is an evidence wall: prints and paper posters taped up crooked, with zone tabs printed on a sticky strip of tape. Only clips of about 1 MB or less play on cards.
- About stacks loud paper posters with `position: sticky`. Each poster has its own small ink character (`Mascot.tsx`: blinking eyes, pink cheeks) that moves only while on screen. Sponsors prints a typed brand name on the tape and on an event. Real Mela 3.0 photos are tacked up as prints. Packages are tickets, biggest first.
- Paper colours: tape yellow, #ff6a88, sea, #ff8a3d, chalk, always with ink text. Tilt stays under 3 degrees so text reads.
- Booking (`#/book`) is tickets and stubs in the same colours, with no video or WebGL, because it carries the registration rush. Once a student has a booking it opens on My passes (`src/passes.css`): unpaid seats first, then yellow torn-stub tickets, then what is waiting or over. A pass opens full screen, QR on white, and works without internet.
- The MART desk (`#/desk`, `src/desk.css`) is its own app: no fest tab bar, its own bar (Today, People, Scan, Payments, Jobs) and a More page. Calm on purpose. Barlow for everything but the page name and the scan verdict; yellow means "tap" or "you are here", green "in", red "stop".
- The live strip (`src/booking/Strip.tsx`, `src/strip.css`) is a scoreboard fixed to the top of every page for signed-in students: dark lamp board, tape-yellow numbers, red only when something is pressing. It reserves its own height through `--nav-h`. It never shows on the desk or to visitors.
- On phones the About posters are only as tall as their content, with the character beside the title.
- Register is a stall with its shutter down. Swap `src/pages/Register.tsx` when registration opens.
- Photos in `public/img` are stock placeholders; replace under the same names.
