const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Replace the single pathBottomY with two separate endpoints
appContent = appContent.replace(
  /const pathBottomY = \(level\.rows - 1\) \* \(CELL_SIZE \+ GRID_GAP\) \+ CELL_SIZE \/ 2;/g,
  `const pathBottomLeftY = (level.rows - 1) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
      const pathBottomRightY = level.rows * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;`
);

// Update the drawing logic to use the two different endpoints
appContent = appContent.replace(
  /ctx\.moveTo\(pathLeft, pathBottomY\); \/\/ Start at IN pad/g,
  `ctx.moveTo(pathLeft, pathBottomLeftY); // Start above IN pad`
);

appContent = appContent.replace(
  /ctx\.lineTo\(pathRight, pathBottomY\); \/\/ Down to OUT pad/g,
  `ctx.lineTo(pathRight, pathBottomRightY); // Down encompassing OUT pad`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Path endpoints separated for IN and OUT pads.');
