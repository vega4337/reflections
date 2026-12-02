# Reflections

The Meridian Atlas is an eighteen-chamber optical puzzle. Turn mirrors, split light, and illuminate every receiver and relay at once. The Classic Lab contains the original 38 free-angle experiments and uses its existing progress save.

## Play locally

With Node.js 20 or newer, run `npm start` and open [the observatory](http://127.0.0.1:4173/). Run `npm test` for both campaigns. The site serves plain HTML, CSS, and JavaScript modules, with no build step, dependencies, or network assets. For static hosting, publish the root HTML, CSS, and JavaScript files together with `apple-touch-icon.png`.

## The Meridian Atlas

Tap a mirror or movable splitter, then use the angle slider below Undo and Reset to aim in 0.1° steps. You can also drag the end of the optic directly. Its surface and the reflected beam move continuously on mouse and touch. Reach farther from the pivot for a finer angular adjustment, or drag sideways from the center. The current angle appears on the board as you drag. Arrow keys nudge the selected optic by 1°, and Shift + arrow nudges by 5°.

The opening chamber starts with two live beams. Send amber to the sun and blue to the crescent. Chamber two introduces a pass-through relay. Chamber three adds a counter-rotating mirror pair. Later chambers combine stops, multiple branches, reversed shafts and steerable splitters.

In **Double stars** (chambers 13–15), each color splits between two receivers. By the third chamber, the two splitters turn in opposite directions and three relays mark the paths. **Outer limits** (chambers 16–18) introduces a third receiver on amber, then on blue. The final chamber, **Grand conjunction**, asks you to light three suns, three crescents and four relays at once.

One uninterrupted drag counts as one adjustment. Undo restores the previous angle, including any linked optics. Hints name a surface angle on a verified route. The atlas accepts any alignment that lights all targets. It saves your position and best adjustment count on this device. Existing preview saves migrate for the nine chambers whose layouts carry over.

### Optics and verification

The continuous tracer reuses the classic game's reflection and intersection functions. It follows rays from their actual impact points to a finite silver surface, the edge of a relay or stop, a receiver, or the chart boundary. At the first prism the transmitted branch is amber and the reflected branch is blue. Subsequent splitters preserve the incident color. The tracer tracks position, direction, last optic, and spectral band to terminate repeated paths. A segment budget bounds near-parallel cavities.

Every chamber has a tested solution reachable with direct aiming. Tests also cover off-center impacts, fractional shaft gearing, spectral filters, occlusion, cycles and 200 randomized free-angle configurations per chamber. Continuous aiming admits a range of valid winning angles. The adjustment count records how the player arrived there.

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
