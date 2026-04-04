const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// We need to carefully replace the canvas rendering properties without messing up the logic.
// 1. Expand the canvas dimensions. It is currently:
// width={(level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP + 2 * (CELL_SIZE + GRID_GAP)) * scale}
// We will increase the padding from 2 cells (which is 1 cell on each side) to 3 cells (1.5 on each side).

appContent = appContent.replace(
  /width=\{\(level\.cols \* \(CELL_SIZE \+ GRID_GAP\) - GRID_GAP \+ 2 \* \(CELL_SIZE \+ GRID_GAP\)\) \* scale\}/g,
  `width={(level.cols * (CELL_SIZE + GRID_GAP) - GRID_GAP + 3 * (CELL_SIZE + GRID_GAP)) * scale}`
);

appContent = appContent.replace(
  /height=\{\(level\.rows \* \(CELL_SIZE \+ GRID_GAP\) - GRID_GAP \+ 2 \* \(CELL_SIZE \+ GRID_GAP\)\) \* scale\}/g,
  `height={(level.rows * (CELL_SIZE + GRID_GAP) - GRID_GAP + 3 * (CELL_SIZE + GRID_GAP)) * scale}`
);

// 2. We need to shift the drawing context down and right to perfectly center it within the newly expanded canvas.
// The old translation was: `ctx.translate(CELL_SIZE + GRID_GAP, CELL_SIZE + GRID_GAP);`
appContent = appContent.replace(
  /\/\/ Translate the origin so the grid is centered, leaving a 1-cell border for exiting ants\n\s*ctx\.translate\(CELL_SIZE \+ GRID_GAP, CELL_SIZE \+ GRID_GAP\);/,
  `// Translate the origin so the grid is centered, with 1.5 cell border for padding
      ctx.translate((CELL_SIZE + GRID_GAP) * 1.5, (CELL_SIZE + GRID_GAP) * 1.5);`
);

// 3. We must update the `updateScale` algorithm to know the canvas is physically larger so it doesn't push it off screen.
// Old padding calculation: `const padding = 2 * (CELL_SIZE + GRID_GAP);`
appContent = appContent.replace(
  /const padding = 2 \* \(CELL_SIZE \+ GRID_GAP\);/,
  `const padding = 3 * (CELL_SIZE + GRID_GAP);`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Canvas successfully expanded to reveal the hidden elements!');
