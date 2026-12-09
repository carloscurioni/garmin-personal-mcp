# Connect workout builder (browser driver)

Garmin's Personal API is read-only, so this MCP server cannot write workouts. This folder holds a
workaround: a script that drives the Garmin Connect **web page** (as the logged-in user) to build a
structured running workout, save it and add it to the Garmin calendar.

It clicks and types in the page; it does not call any Garmin API directly.

## Use

1. Log in to Garmin Connect and open `https://connect.garmin.com/app/workout/create/running`.
2. Run `driver.js` in the page (console, or a browser-automation tool).
3. Call `await __gw.make(name, steps, dates)`; it returns a text summary of what the page saved.
4. Reload the create page before each new workout.

```js
await __gw.make('14 km com 8 em RM', [
  { t: 'wu',  d: { km: 3 }, g: { pace: [370, 400] }, n: 'Aquecimento' },
  { t: 'run', d: { km: 8 }, g: { pace: [335, 342] }, n: 'Ritmo de maratona' },
  { t: 'cd',  d: { km: 3 }, g: { pace: [370, 400] } },
], ['2026-12-31', '2027-01-07']);
```

Step: `t` = `wu | run | rec | cd`; `d` = `{km}`, `{sec}` or `{}` (lap button); `g` = `{pace:[fastSec, slowSec]}`
(seconds per km), `{hr:[lo, hi]}` or omitted; `n` = note. Repeat: `{ rep: n, steps: [a, b] }` (two steps).

## Known limits

- One intensity target per step (pace or heart rate), as in the Garmin editor.
- Depends on the page's current class names and labels (English UI); it breaks when Garmin changes them.
- Always read the returned summary: it is taken from the page after editing, so a wrong pace shows there.
