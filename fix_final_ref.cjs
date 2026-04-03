const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

appContent = appContent.replace(
  /startTime: newStartTime, duration: 200 \};/g,
  `startTime: performance.now(), duration: 200 };`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed one last reference error.');
