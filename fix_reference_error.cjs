const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Ah, the regex replacement for `startTime: performance.now(), duration: 500` accidentally caught the `startJumpAnim` function!
// `startJumpAnim` is OUTSIDE the `sortedThinkingAnts` loop where `newStartTime` is defined.
// So `newStartTime` is undefined there.
// We need to revert `newStartTime` back to `performance.now()` in `startJumpAnim`.

appContent = appContent.replace(
  /startTime: newStartTime, duration: 500,/g,
  `startTime: performance.now(), duration: 500,`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed ReferenceError in startJumpAnim');
