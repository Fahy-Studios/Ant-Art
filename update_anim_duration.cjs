const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Update tile dying duration on jump landing
appContent = appContent.replace(
  /duration: 250/g,
  'duration: 200'
);

// Update ant's eating duration on jump landing
appContent = appContent.replace(
  /duration: isEating \? 250 : 120/g,
  'duration: isEating ? 200 : 120'
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Animation duration reduced to 200ms.');
