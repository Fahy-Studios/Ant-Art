const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// I declared `outPx` etc in the `renderPadsReplacement` but they were already declared at the top of the render function
// for the "U-shaped path"!
// `const outPx = level.cols * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;` (wait, that was outCx)

// Let's just remove the `const` declarations in my `renderPadsReplacement` and reuse the ones from the top.
appContent = appContent.replace(
  /const inPx = -1 \* \(CELL_SIZE \+ GRID_GAP\);/g,
  ``
);
appContent = appContent.replace(
  /const inPy = level\.rows \* \(CELL_SIZE \+ GRID_GAP\);/g,
  ``
);
appContent = appContent.replace(
  /const inCx = inPx \+ CELL_SIZE \/ 2;/g,
  ``
);
appContent = appContent.replace(
  /const inCy = inPy \+ CELL_SIZE \/ 2;/g,
  ``
);
appContent = appContent.replace(
  /const outPx = level\.cols \* \(CELL_SIZE \+ GRID_GAP\);/g,
  ``
);
appContent = appContent.replace(
  /const outPy = level\.rows \* \(CELL_SIZE \+ GRID_GAP\);/g,
  ``
);
appContent = appContent.replace(
  /const outCx = outPx \+ CELL_SIZE \/ 2;/g,
  ``
);
appContent = appContent.replace(
  /const outCy = outPy \+ CELL_SIZE \/ 2;/g,
  ``
);

// Wait, `inPx` was defined where?
// At the top of the canvas renderer:
//       const inCx = -1 * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
//       const outCx = level.cols * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
//       const inPx = -1 * (CELL_SIZE + GRID_GAP); // NO, this isn't there!
// If I removed it, I need to add it back to the top or just rename my constants.
