const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The issue: "they seem to jump into a position that is slightly to the right of IN instead of direclty on top of it"
// This is because `getAbsoluteCellCenter` adds 1 cell of padding:
// `const logicalX = (c + 1) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;`
// `const logicalY = (r + 1) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;`

// BUT, earlier we expanded the canvas padding to 1.5 cells!
// We changed `ctx.translate` to `(CELL_SIZE + GRID_GAP) * 1.5` for the canvas drawing.
// So the actual drawing is shifted right and down by 1.5 cells.
// But `getAbsoluteCellCenter` is still using `+ 1` cell offset.
// That is exactly 0.5 cells off!
// We need to update `getAbsoluteCellCenter` to use `+ 1.5`.

const oldLogicX = /const logicalX = \(c \+ 1\) \* \(CELL_SIZE \+ GRID_GAP\) \+ CELL_SIZE \/ 2;/;
const newLogicX = `const logicalX = (c + 1.5) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;`;

const oldLogicY = /const logicalY = \(r \+ 1\) \* \(CELL_SIZE \+ GRID_GAP\) \+ CELL_SIZE \/ 2;/;
const newLogicY = `const logicalY = (r + 1.5) * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;`;

appContent = appContent.replace(oldLogicX, newLogicX);
appContent = appContent.replace(oldLogicY, newLogicY);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed logical cell center padding offset to 1.5 cells.');
