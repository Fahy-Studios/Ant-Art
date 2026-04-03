const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// 1. Restore the EXACT jumping paths and grid entry logic from before I messed it up.
// Target jump destinations back to (-1, level.rows) for both queue and waiting list.
appContent = appContent.replace(
  /startJumpAnim\(blob, 0, level!\.rows, 'queue', queueIdx, false, target\.c, target\.r\);/,
  `startJumpAnim(blob, -1, level!.rows, 'queue', queueIdx, false, target.c, target.r);`
);

appContent = appContent.replace(
  /startJumpAnim\(blob, 0, level!\.rows, 'waiting', slotIdx, false, target\.c, target\.r\);/,
  `startJumpAnim(blob, -1, level!.rows, 'waiting', slotIdx, false, target.c, target.r);`
);

// Restore DEST_COL to -1 for exiting
appContent = appContent.replace(
  /const DEST_COL = level!\.cols - 1;/g,
  `const DEST_COL = -1;`
);

// 2. Add an explicit state to track the active count exactly how the user asked.
// We need a separate state, `activeCounter`. 
// We will add it at the top of App.tsx
appContent = appContent.replace(
  /const \[dyingTiles, setDyingTiles\] = useState<DyingTile\[\]>\(\[\]\);/,
  `const [dyingTiles, setDyingTiles] = useState<DyingTile[]>([]);\n  const [activeCounter, setActiveCounter] = useState(0);`
);

// Reset counter on initLevel
appContent = appContent.replace(
  /setDyingTiles\(\[\]\);\n\s*setLossReason\(''\);/,
  `setDyingTiles([]);\n    setActiveCounter(0);\n    setLossReason('');`
);

// 3. Update the limits to use `activeCounter`
appContent = appContent.replace(
  /currentActiveCount >= MAX_SIMULTANEOUS_ANTS/g,
  `activeCounter >= MAX_SIMULTANEOUS_ANTS`
);
appContent = appContent.replace(
  /Traffic: \{currentActiveCount\}/g,
  `Traffic: {activeCounter}`
);

// 4. Update the logic for INCREMENTING the counter.
// "As soon as an ant touches the entry button, it is counted"
// This happens when the `startJumpAnim` finishes and it gets added to `activeBlobs` in the jumping `useEffect`.
// Let's find the `useEffect` that processes finished jump animations.
const finishedJumpsRegex = /setActiveBlobs\(abs => \[\.\.\.abs, \{ \n\s*id: crypto\.randomUUID\(\),/;
const newFinishedJumps = `setActiveBlobs(abs => [...abs, { 
                      id: crypto.randomUUID(),`;

// Wait, we need to `setActiveCounter(c => c + 1)` exactly when the ant finishes jumping INTO the grid.
// If `!isBounce`, it's entering the grid.
const jumpProcessRegex = /const landingTile = newGrid\[targetRow\]\[targetCol\];/;
const newJumpProcess = `if (!isBounce) setActiveCounter(c => Math.min(c + 1, MAX_SIMULTANEOUS_ANTS));\n                  const landingTile = newGrid[targetRow][targetCol];`;
appContent = appContent.replace(jumpProcessRegex, newJumpProcess);


// 5. Update the logic for DECREMENTING the counter.
// "The count is removed if either the ant digit becomes 0, or the ant steps on the out button."
// The exact moment a digit hits 0 is in `finishBlobMove`.
const digitZeroRegex = /if \(digit <= 0\) \{/;
const newDigitZero = `if (digit <= 0) {\n        // Count removed because digit hit 0\n        setActiveCounter(c => Math.max(0, c - 1));`;
appContent = appContent.replace(digitZeroRegex, newDigitZero);

// The exact moment it steps on the OUT button is when it reaches `DEST_ROW` and `DEST_COL`.
const exitOutRegex = /if \(row === DEST_ROW && col === DEST_COL\) \{/;
const newExitOut = `if (row === DEST_ROW && col === DEST_COL) {\n                    // Count removed because it hit the OUT button\n                    setActiveCounter(c => Math.max(0, c - 1));`;
appContent = appContent.replace(exitOutRegex, newExitOut);

// 6. Draw the Entry and Exit buttons EXACTLY where the ants launch/land (bottom-left and bottom-right).
// Actually, earlier the user explicitly asked to put the Entry by the entry point (bottom-left) and the Exit by the *right side of the grid*.
// "by the entry point (where they land when launched from que) and by exit (same location of entry, but on the right side of grid)"
// Wait. If they exit on the RIGHT side of the grid, their `DEST_COL` must be `level.cols`.
// Since the entry is `col: -1`, the exit must be `col: level.cols`.
// Let's modify `DEST_COL` for exiting ants.
appContent = appContent.replace(
  /const DEST_COL = -1;/g,
  `const DEST_COL = level!.cols;`
);

// We need to fix the pathfinding to allow them to walk to `level.cols` (Right side).
// In `isOuterRing` logic:
appContent = appContent.replace(
  /const isOuterRing = n\.r === level!\.rows && n\.c >= -1 && n\.c <= level!\.cols; \/\/ Only bottom edge is valid/g,
  `const isOuterRing = n.r === level!.rows && n.c >= -1 && n.c <= level!.cols;`
);

// We also need to fix the explicit directional movement along the bottom edge so it walks right towards `level.cols` instead of left to `-1`.
const bottomEdgeMoveRegex = /\/\/ Follow bottom edge to the right towards OUT pad[\s\S]*?else if \(col > level!\.cols - 1\) \{ nextC = col - 1; dir = 'left'; \}/;
appContent = appContent.replace(
  bottomEdgeMoveRegex,
  `// Follow bottom edge to the right towards OUT pad (level!.cols)
                    if (col < level!.cols) { nextC = col + 1; dir = 'right'; }
                    else if (col > level!.cols) { nextC = col - 1; dir = 'left'; }`
);

// 7. Render the visual pads at `col: -1` (IN) and `col: level.cols` (OUT).
// The canvas is currently scaled to `level.cols * CELL_SIZE`. 
// We added a 1-cell border padding `ctx.translate(CELL_SIZE + GRID_GAP, CELL_SIZE + GRID_GAP);`
// So `col = -1` draws at `-1 * (CELL_SIZE + GRID_GAP)`. This is PERFECTLY inside the canvas padding!
const oldRenderPads = /\/\/ Draw Entry \(IN\) pad[\s\S]*?\/\/ Draw dying tiles/;
const newRenderPads = `// Draw Entry (IN) pad
      if (level) {
          const entryPx = -1 * (CELL_SIZE + GRID_GAP);
          const entryPy = level.rows * (CELL_SIZE + GRID_GAP);
          const radius = 12;
          
          // IN Pad (Green)
          ctx.fillStyle = '#4ade80'; 
          ctx.beginPath(); ctx.roundRect(entryPx, entryPy, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.3)'; 
          ctx.beginPath(); ctx.roundRect(entryPx, entryPy, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); ctx.fill();
          ctx.fillStyle = '#14532d'; ctx.font = '900 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('IN', entryPx + CELL_SIZE/2, entryPy + CELL_SIZE/2 + 2);

          // OUT Pad (Red)
          const exitPx = level.cols * (CELL_SIZE + GRID_GAP);
          const exitPy = level.rows * (CELL_SIZE + GRID_GAP);
          ctx.fillStyle = '#f87171';
          ctx.beginPath(); ctx.roundRect(exitPx, exitPy, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.3)'; 
          ctx.beginPath(); ctx.roundRect(exitPx, exitPy, CELL_SIZE, CELL_SIZE/2, {tl: radius, tr: radius, bl: 0, br: 0}); ctx.fill();
          ctx.fillStyle = '#7f1d1d'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('OUT', exitPx + CELL_SIZE/2, exitPy + CELL_SIZE/2 + 2);
      }

      // Draw dying tiles`;

appContent = appContent.replace(oldRenderPads, newRenderPads);


// 8. Delete the unused currentActiveCount variable
appContent = appContent.replace(
  /\/\/ Every ant that isn't disappearing or bouncing back to waiting list counts towards the 5 limit\n\s*const currentActiveCount = activeBlobs\.filter\(a => !a\.isDisappearing\)\.length;\n/,
  ``
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Strict counter logic implemented and pads correctly placed outside grid.');
