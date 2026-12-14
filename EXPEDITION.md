# The Fells · Expedition build

Download The-Fells.html and open it in a WebGL browser. The file includes the code and menu images. For development, serve this folder with python3 -m http.server 8000 and open index.html.

## A first night

1. Walk to a pine. Select 1 and face its trunk within four metres. Use E or click three times for an ordinary tree. A shorter pine gives two normal logs. You can also harvest fallen timber.
2. Press B to select a shelter and again to cycle designs. Face a dry clearing and press E. The doorway faces you. The plan also opens from the hammer, toolbox or a timber slot.
3. Stand within 3.6 metres of the shelter between 17:00 and 06:00. Press R to wake at 06:30. The cold limits are game balance values.

| Plan | Cost | Cold limit |
| --- | --- | --- |
| Lean-to | 2 normal logs | −8 °C |
| A-frame | 4 matured logs | −25 °C |
| Timber lodge | 6 hardwood logs | −55 °C |

Tall conifers give matured logs. Birch, broadleaf trees and large jungle trees supply hardwood. The first five slots stay fixed. Bow and knife are placeholders. Slots 6–8 track timber and 9–0 are empty. Camp structures, harvested trees, logs and the time at the last camp action save in local browser storage when available. Moving the file or changing browser profiles can start a new save.

## Field controls

Use WASD, mouse, Shift to sprint, Space to jump, F to fly, C to descend and Esc to pause. Shift + number selects a viewpoint. N finds a nearby herd. Point at an animal to inspect its herd's current activity, food and water. Use Ctrl or Command + S for developer controls. Apply a weather level and hour there to preview storms. Labels show drinking points, shoals and flocks.

A day lasts 24 minutes of active play. Levels 1–5 cover calm skies, breeze, cloud, drizzle and snow. Levels 6–10 are escalating rain or snow storms. The chance of a storm when the weather changes rises from 19% in daylight to 58% at night. Weather affects visibility, temperature and shelter suitability.

## Scope and checks

The game simulates nearby herds, flocks and schools while their regions are loaded. Food and water are shared at herd level. Predator choices use species, relative size, distance and sight lines. Separate flock routes use water and highland nodes. Fish stay in local pools. Animals and weather fronts are transient. Disconnected terrain can still strand a herd. No player combat, full inventory management or player health simulation is included.

Run node landscape-check.cjs for the terrain scan and node expedition-check.cjs for headless simulation checks. The latter uses a stub graphics context and does not measure GPU performance.
