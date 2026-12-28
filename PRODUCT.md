# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 19 + TypeScript + Vite, static build for GitHub Pages under the mart-mdi account (repo not created yet; ask before creating). Chosen to match the MART order form so registration (Supabase) can slot in later. Delegated: the user left the stack and design to Claude.

## Current state

The circus site (from MART's mockup) is the front page; the lockdown teaser is at `#/teaser`. The registration forms are a preview: nothing is saved until `src/lib/registration.ts` is connected to a backend. Still needed from MART: prices, real time slots (the ones shown are samples), confirmed list of bookable games.

## Users

MDI Gurgaon students (and later invited guests), mostly on phones, opening a link shared in batch groups and on Instagram in the weeks before the fest. Their job right now: find out what MART Mela is, when it is, and what they can do there; later, register for capped events the second registration opens.

## Product Purpose

The one website for MART Mela, the fest run by MART (MDI's merch team) on Saturday 16 January 2027 at MDI Gurgaon. Phase 1 (now): a locked teaser with a countdown and the full lineup. Phase 2: open the site, add registration for capped events with a Postgres seat-claim function, waitlist, admin export.

## Positioning

A campus mela with real rides, games, craft stalls, costumed roamers and an evening stage, presented as an open-world game night rather than a college-fest poster.

## Operating Context

Shared as a link; viewed on phones in hostels and classrooms; revisited as the date nears. Registration rush later: up to 1000 sign-ups in 5 minutes for capped events.

## Capabilities and Constraints

- No event times appear on the site (user's rule); the countdown targets 00:00 IST, 16 Jan. Times exist only in MART's internal list.
- Lineup is confirmed by the user. Venue spaces inside MDI are not yet named.
- Day events 1 PM to 6 PM; candy floss 1 PM to 8 PM; stage acts 7:30 PM to 9 PM (fire juggler 7:30, shadow show 8:00, retro musician 8:30). "Mickey mouse big one" has no time given.
- No buttons/links beyond the page itself for now (user: "add buttons later").
- Undecided: unlock behaviour at zero, registration flow, social handles.

## Brand Commitments

- Look: GTA meets Indian carnival, chosen by the user. Original work only: no Rockstar logos, fonts, characters or art; no Disney characters drawn.
- A giant wheel that rolls is a requested signature.
- MDI visuals allowed if needed.

## Evidence on Hand

The 18-item lineup with timings (in the user's message, recorded in src/data/events.ts). No photos, logos, sponsors or social links supplied; none may be invented.

## Product Principles

1. The date and the lineup are findable in seconds on a phone.
2. Hype through motion, never at the cost of reading or load time.
3. Every claim on the page is a fact MART gave us.
4. Phase 1 must not paint us into a corner for registration.

## Accessibility & Inclusion

Reduced-motion users get a still, complete page. Text contrast AA on the night ground.
