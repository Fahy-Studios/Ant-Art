const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Remove the dashed center line inside the path
const removeDashedLineRegex = /\/\/ 3\. Draw dashed center line inside the path[\s\S]*?ctx\.setLineDash\(\[\]\);/g;
appContent = appContent.replace(removeDashedLineRegex, `// 3. (Dashed center line removed per user request)`);

// 2. Change the dotted line around IN and OUT into a solid line
// IN Pad:
const inPadDashedRegex = /ctx\.setLineDash\(\[4, 4\]\);\s*ctx\.stroke\(\);\s*ctx\.setLineDash\(\[\]\);/g;
appContent = appContent.replace(inPadDashedRegex, `ctx.stroke(); // Solid line`);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Path styles updated to solid.');
