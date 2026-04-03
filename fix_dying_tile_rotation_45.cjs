const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

appContent = appContent.replace(
  /const rotationAnim = Math\.pow\(p, 2\) \* Math\.PI; \/\/ 180 degree twist/,
  `const rotationAnim = Math.pow(p, 2) * (Math.PI / 4); // 45 degree twist`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Dying tile rotation updated to 45 degrees.');
