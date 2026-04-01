const fs = require('fs');
const appPath = 'src/App.tsx';
let appContent = fs.readFileSync(appPath, 'utf8');

// Change duration from 1000 to 500
appContent = appContent.replace(
  'duration: 1000, moveProgress: 0',
  'duration: 500, moveProgress: 0'
);

// Update comment
appContent = appContent.replace(
  '// p goes from 0 to 1 over 1000ms',
  '// p goes from 0 to 1 over 500ms'
);

fs.writeFileSync(appPath, appContent);
console.log('Fixed disappearing duration to 500ms.');
