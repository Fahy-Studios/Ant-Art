const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Wait! In the JSX, the queue buttons are disabled using this logic:
// `disabled={bIdx !== 0 || (activeBlobs.filter(a => !a.isExiting).length + jumpAnims.length >= MAX_SIMULTANEOUS_ANTS)}`
// I need to update this exact logic block inside the JSX as well, otherwise the buttons will un-disable incorrectly.

appContent = appContent.replace(
  /activeBlobs\.filter\(a => !a\.isExiting\)\.length \+ jumpAnims\.length >= MAX_SIMULTANEOUS_ANTS/g,
  `currentActiveCount >= MAX_SIMULTANEOUS_ANTS`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Disabled states updated.');
