const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// There's a tiny logic bug in my previous replacement for the bottom edge movement.
// The jump point for the waiting list is: `const DEST_ROW = level!.rows; const DEST_COL = -1;`
// If an ant is on the bottom edge (`row === maxR`), it should move LEFT towards `minC` (-1).
// `else if (row === maxR && col > minC) { nextC = col - 1; dir = 'left'; }`
// This is exactly what I wrote. So if it hits the bottom edge, it correctly walks left towards the jump point.

// Wait, the "bottom edge moves right" logic in the original counter-clockwise flow was:
// `else if (row === maxR && col < maxC) { nextC = col + 1; dir = 'right'; }`
// If we change it to move LEFT, it's CLOCKWISE, not counter-clockwise!
// Let's visualize the grid perimeter:
// Top Edge (minR): moves Left (counter-clockwise)
// Left Edge (minC): moves Down (counter-clockwise)
// Bottom Edge (maxR): moves Right (counter-clockwise)
// Right Edge (maxC): moves Up (counter-clockwise)

// BUT, our destination point is `maxR, minC` (Bottom-Left).
// If an ant is on the Bottom Edge and follows counter-clockwise (moves RIGHT), it goes towards the Bottom-Right corner. Then UP the right edge, LEFT across the top edge, DOWN the left edge... taking a MASSIVE detour around the whole board just to reach the Bottom-Left!
// Oh! If we want them to traverse *efficiently*, they should just go straight to the destination.
// But you specifically asked: "only when exiting (counter clockwise)".
// If they MUST go counter-clockwise, the bottom edge MUST move RIGHT.
// Let's fix that.

appContent = appContent.replace(
  /\/\/ Bottom edge moves Left \(towards minC\)\s*else if \(row === maxR && col > minC\) \{ nextC = col - 1; dir = 'left'; \}/,
  `// Bottom edge moves Right
                    else if (row === maxR && col < maxC) { nextC = col + 1; dir = 'right'; }`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Fixed counter clockwise bottom edge.');
