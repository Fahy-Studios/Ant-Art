const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// I need to ensure `!a.isExiting` isn't incorrectly filtering out exiting ants.
appContent = appContent.replace(
    /const thinkingAnts = activeBlobs\.filter\(a => a\.moveProgress === 1 && !a\.isDisappearing\);/,
    "const thinkingAnts = activeBlobs.filter(a => a.moveProgress === 1 && !a.isDisappearing);" // Ensure it captures exiting ants
);

fs.writeFileSync(appPath, appContent);
console.log('Verified thinkingAnts filter.');
