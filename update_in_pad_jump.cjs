const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The user noted: "the launched ants from que seem to be landing on the exit spot. They should land on the IN button directly"
// The jumping logic is `startJumpAnim(blob, -1, level!.rows, 'queue', queueIdx, false, target.c, target.r);`
// `col: -1, row: level.rows`. 
// Let's check where the IN and OUT buttons are actually drawn.
// IN Pad: `const inPx = -1 * (CELL_SIZE + GRID_GAP);`
// OUT Pad: `const outPx = level.cols * (CELL_SIZE + GRID_GAP);`
// And `row: level.rows` for both.
// Wait, if the ant is jumping to `targetCol = -1` and `targetRow = level.rows`, it SHOULD be landing exactly on the IN button!
// Why does the user say it's landing on the "exit spot"?
// The exit spot is at `level.cols` (right side). 
// Perhaps the OUT button is being drawn on the left?
// Or maybe the jump logic is landing them at the original `target.entryCol` but it's jumping to `-1`?

// Ah! `targetRow` and `targetCol` in `startJumpAnim` are the final destinations!
// The jump function is:
// `startJumpAnim = (blob: Blob, targetCol: number, targetRow: number, source: 'queue' | 'waiting', sourceIdx: number, isBounce: boolean, finalTargetCol: number, finalTargetRow: number)`
// The calculation inside `startJumpAnim` for the end position of the jump is:
// `const endPos = isBounce ? getAbsoluteElementCenter('waiting', targetCol) : getAbsoluteCellCenter(level!.rows - 1, targetCol);`
// Wait! `getAbsoluteCellCenter(level!.rows - 1, targetCol)` is hardcoded to `level.rows - 1`!
// So it ignores `targetRow` and jumps to the BOTTOM ROW of the grid (`level.rows - 1`).
// And `targetCol` is passed as `-1`.
// So it's jumping to `row: level.rows - 1, col: -1`.
// This is exactly one tile ABOVE the IN pad!

// We need to fix `startJumpAnim` to use the provided `targetRow` instead of hardcoding `level.rows - 1`.

appContent = appContent.replace(
  /getAbsoluteCellCenter\(level!\.rows - 1, targetCol\);/g,
  `getAbsoluteCellCenter(targetRow, targetCol);`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed jump animation landing coordinates.');
