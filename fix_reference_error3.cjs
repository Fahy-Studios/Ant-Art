const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The regex replacement also caught `finishBlobMove`, which is OUTSIDE the `setTimeout`!
// We need to revert it there too.

appContent = appContent.replace(
  /isExiting: true, startTime: newStartTime, duration: 50,/g,
  `isExiting: true, startTime: performance.now(), duration: 50,`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed ReferenceError in finishBlobMove');
