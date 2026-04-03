const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The issue with incrementing:
// `if (!isBounce) setActiveCounter(c => Math.min(c + 1, MAX_SIMULTANEOUS_ANTS));`
// This line is inside `if (targetRow >= 0 && targetRow < level!.rows && targetCol >= 0 && targetCol < level!.cols) {`
// But wait! For IN jumps, `targetRow` is `level!.rows` and `targetCol` is `-1` or `0`.
// `level!.rows < level!.rows` is FALSE!
// So it never enters the `if` block, and the counter is NEVER incremented!
// Let's move the increment logic OUTSIDE the bounding box check.

const originalJumpHandler = `                  if (targetRow >= 0 && targetRow < level!.rows && targetCol >= 0 && targetCol < level!.cols) {
                      if (!isBounce) setActiveCounter(c => Math.min(c + 1, MAX_SIMULTANEOUS_ANTS));
                  const landingTile = (targetRow >= 0 && targetRow < level!.rows && targetCol >= 0 && targetCol < level!.cols) ? newGrid[targetRow][targetCol] : undefined;
                      if (landingTile.state === 'colored' && landingTile.color === blob.color) {`;

const fixedJumpHandler = `                  // If it's a new deployment jump, increment counter immediately!
                  if (!isBounce) setActiveCounter(c => Math.min(c + 1, MAX_SIMULTANEOUS_ANTS));
                  
                  if (targetRow >= 0 && targetRow < level!.rows && targetCol >= 0 && targetCol < level!.cols) {
                      const landingTile = newGrid[targetRow][targetCol];
                      if (landingTile.state === 'colored' && landingTile.color === blob.color) {`;

appContent = appContent.replace(originalJumpHandler, fixedJumpHandler);

// Also check the decrement logic:
// `if (row === level!.rows && col === level!.cols && !currentPassedOut) {`
// If `col === level!.cols`, then it's stepping on the OUT pad. 
// BUT wait, is `level!.cols` actually the OUT pad? Yes, `(level.cols - 1)` is the last column inside.
// Oh wait, earlier we set `outPx = level.cols * (CELL_SIZE + GRID_GAP);`. So it IS `level.cols`.
// Wait... let me double check the OUT pad destination.
// In `startJumpAnim` for Queue: `startJumpAnim(blob, -1, level!.rows, 'queue'...`
// The OUT pad is on the right. 

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed counter increment scope.');
