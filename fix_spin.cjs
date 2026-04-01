const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

appContent = appContent.replace(
  '// Spin: rotate 3 full times (Math.PI * 6)',
  '// Spin: rotate 1 full time (Math.PI * 2)'
);

appContent = appContent.replace(
  'finalRotation = rotation + (p * Math.PI * 6);',
  'finalRotation = rotation + (p * Math.PI * 2);'
);

fs.writeFileSync(appPath, appContent);
console.log('Fixed disappearing spin to exactly 360 degrees.');
