const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// There are multiple instances of moveTo and lineTo using pathBottomY that the previous regex missed.
appContent = appContent.replace(
  /ctx\.moveTo\(pathLeft, pathBottomY\);/g,
  `ctx.moveTo(pathLeft, pathBottomLeftY);`
);

appContent = appContent.replace(
  /ctx\.lineTo\(pathRight, pathBottomY\);/g,
  `ctx.lineTo(pathRight, pathBottomRightY);`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed leftover pathBottomY variables.');
