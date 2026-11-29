# Reflections

The Meridian Atlas is a twelve-chamber optical puzzle. Turn mirrors, split light, and illuminate every receiver and relay at once. The Classic Lab contains the original 38 free-angle experiments and uses its existing progress save.

## Play locally

With Node.js 20 or newer, run `npm start` and open [the observatory](http://127.0.0.1:4173/). Run `npm test` for both campaigns. The site serves plain HTML, CSS, and JavaScript modules, with no build step, dependencies, or network assets. For static hosting, publish the root HTML, CSS, and JavaScript files together.

## The Meridian Atlas

Tap a mirror to turn it clockwise by 45°. Shift-click turns it counterclockwise. A focused optic also accepts the arrow keys. To inspect a mirror without moving it, select its coordinate beside the angle dial. A turn of a shared shaft counts as one move regardless of the number of pieces attached to it.

| Chambers | What changes | Shortest solutions |
| --- | --- | --- |
| 1–3 | Trace a single beam, pass through a relay, and fold a path through three mirrors. | 2–4 turns |
| 4–6 | Split the beam between two receivers and learn to steer linked mirrors. | 5–7 turns |
| 7–9 | Hold several branches at once and account for reversed gearing. | 8–10 turns |
| 10–12 | Rotate splitters, couple a splitter to a mirror, then steer two splitters on one shaft. | 11–13 turns |

Undo rewinds a turn. Reset restores the opening angles. A hint identifies one shortest-path move from the current position and leaves the turn to you. The chamber chart and atlas allow free selection. Each chamber remembers its current position and best score in local storage.

### Optics and verification

The chart uses eight ray headings and mirror surfaces at multiples of 22.5°. A shaft has four positions, separated by 45°. In these units the reflected heading is `(surfaceIndex - incidentHeading) mod 8`, the discrete form of equal incidence and reflection angles. Each turn swings the reflected beam by 90°. A splitter follows the same rule on one branch and transmits the other straight through.

`atlas-optics.js` precomputes the nearest object or board edge on each ray. During play, it traces the directed network from the source and processes each outgoing ray just once. Cycles and merging branches therefore terminate. Every receiver and pass-through relay must be lit in the same trace.

The catalog in `atlas-layouts.js` is fixed. Tests enumerate all **350,880 shaft configurations** across its twelve chambers, verify that each chamber has exactly one winning configuration, and cross-check every reflection direction against the classic continuous ray tracer. Shaft moves are independent and reversible, so the sum of the shortest quarter-turn distances on the four-position shafts gives the exact minimum input count. Par rises by one at each chamber. The finale has eleven mirrors, two rotatable splitters, nine shafts, and four simultaneous objectives.

## Classic Lab

Choose **Classic lab** in the navigation or open [the local classic lab](http://127.0.0.1:4173/classic.html). Drag either mirror handle in 5° steps, hold Shift for 1° precision, or use the slider, buttons, or keyboard. Calm mode is untimed. Challenge allows 90 seconds per experiment. The timer pauses while the instructions are open or the page is hidden.

The 38 layouts span eight chapters. Their continuous ray tracer uses the same mirror endpoints, receiver radius, and barrier rectangles as the rendered board. A win is confirmed when the player releases the mirror or slider while connected. `scripts/design-levels.js` reproduces the thirty advanced layouts.

## Browser checks

With the local server running, use a disposable browser session. These checks exercise saved progress in that session.

```sh
npx --yes --package @playwright/cli playwright-cli -s=reflections open http://127.0.0.1:4173
npx --yes --package @playwright/cli playwright-cli -s=reflections run-code --filename=scripts/atlas-browser-check.js
npx --yes --package @playwright/cli playwright-cli -s=reflections run-code --filename=scripts/browser-check.js
```
