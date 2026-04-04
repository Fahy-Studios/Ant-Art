const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The `pathBottomY` currently goes all the way down to `level.rows`, which is where the IN/OUT buttons are located.
// `level.rows * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;`
// The "launching tile" (the bottom row of the grid) is at `level.rows - 1`.
// We need to stop the path at `level.rows - 1`.
// Actually, the IN button is directly below the grid on the left. The first tile above it is at `row = level.rows - 1`.

appContent = appContent.replace(
  /const pathBottomY = level\.rows \* \(CELL_SIZE \+ GRID_GAP\) \+ CELL_SIZE \/ 2;/g,
  `const pathBottomY = (level.rows - 1) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;`
);

// We need to re-render to make sure this connects perfectly.
// Because we use `lineCap = 'round'`, the path will have a semi-circle cap at the end.
// `CELL_SIZE / 2` will extend slightly downwards, beautifully covering the gap and touching the top edge of the IN button!

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Path bottom Y coordinate shifted up by 1 tile.');
