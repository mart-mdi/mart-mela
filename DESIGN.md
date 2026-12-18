# MART Mela — design system

A night fairground under lockdown: heist-game HUD meets an Indian mela. Original work only; no Rockstar or Disney assets.

## Colour (Full palette on a night ground)

| Token | Hex | Role |
|---|---|---|
| `--night` / `--night-2` / `--night-3` | #150b33 / #211250 / #301c6b | page ground, panels, scene stages |
| `--ink` | #0b0620 | arena + stage ground, outlines, text on bright fills |
| `--marigold` | #ffb627 | sodium light: MART, fairground heading, CTA, countdown digits |
| `--rani` | #ff2e88 | arena heading, close section (drenched), accents |
| `--peacock` | #00b3a4 | roaming crew, minimap, secondary accent |
| `--chalk` / `--chalk-dim` | #fff4e0 / #d9cde8 | text / secondary text |
| `--tape` | #ffd23f | crime-scene tape only |

Each zone owns one heading colour: arena rani, fairground marigold, roamers peacock, stage chalk; the close is drenched rani with ink text.

## Type

- **Big Shoulders Display** 700/900: every headline, uppercase, tight 0.8–0.95 leading, outlined with an ink `-webkit-text-stroke` (`paint-order: stroke fill`).
- **Bungee** 400: numerals and the date stamp (countdown, HUD).
- **Barlow** 400/600: reading text; 600 uppercase tracked for fact lines.

## Components

- **Hero**: string lights, skyline of city blocks + tents, the giant wheel (SVG, spins with scroll), wanted-star HUD, crime-scene tape (scrolling text; falls away when the countdown ends), marquee countdown with chasing bulbs, minimap.
- **Stall**: striped scalloped awning (colour rotates rani/marigold/peacock) over a night panel with the event's scene, name, line, heat stars. `wide` spans two columns.
- **Arena card**: stall without awning, ink glass panel, rani corner brackets; sits under sweeping laser lines and paint splats.
- **Parade**: roaming acts walk across a dashed road.
- **Act row**: stage acts as big rows under swinging spotlights.
- **Heat stars**: 5 drawn stars, marigold fill = how wild it is.

## Motion

Every event has its own scene (`src/components/Art.tsx`), which only plays while on screen (`[data-live]` + `.is-live`). Reduced motion stops everything and shows the finished state.

## Content rules

No event times on the site. No invented claims, sponsors or handles.
