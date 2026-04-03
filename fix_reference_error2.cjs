const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Ah, the regex replacement also caught the `startTime` for `newDying.push`!
// `newDying.push` is OUTSIDE the `sortedThinkingAnts.forEach` loop, but INSIDE the `setTimeout` callback.
// `newStartTime` was only defined inside the `.forEach(ant => ...)` loop!
// We can just revert it to `performance.now()` for the `DyingTile` animation.

appContent = appContent.replace(
  /newDying\.push\(\{ id: crypto\.randomUUID\(\), r: mut\.r, c: mut\.c, color: mut\.color, startTime: newStartTime, duration: 200 \}\);/g,
  `newDying.push({ id: crypto.randomUUID(), r: mut.r, c: mut.c, color: mut.color, startTime: performance.now(), duration: 200 });`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed ReferenceError for dying tiles');
