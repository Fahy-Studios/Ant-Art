const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// There is one final limit check to catch, the one in `handleWaitingSlotSelect` and `handleQueueClick`.
// Previously I replaced: `activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS`
// Let's check if there are any remaining variations of this limit check string.

appContent = appContent.replace(
  /if \(currentActiveCount\s*return;/g,
  `if (currentActiveCount >= MAX_SIMULTANEOUS_ANTS) return;`
);

// We should also check the footer message: "All ants are busy!"
appContent = appContent.replace(
  /activeBlobs\.filter\(a => !a\.isExiting\)\.length \+ jumpAnims\.length >= MAX_SIMULTANEOUS_ANTS \? "All ants are busy!" : "Tap an ant to clear its color"/g,
  `currentActiveCount >= MAX_SIMULTANEOUS_ANTS ? "Traffic full! Wait for an ant to exit." : ""`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Finished updating traffic limits.');
