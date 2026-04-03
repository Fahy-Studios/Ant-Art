const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// The rendering logic for tiles is around line 830:
// } else if (tile.state === 'empty') {
//     ctx.fillStyle = 'rgba(219, 234, 254, 0.3)'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
// } else if (tile.state === 'neutral') {
//     ctx.fillStyle = '#808080'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
// } else { ctx.fillStyle = '#D3D3D3'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill(); }

// `state === 'path'` falls into the very last `else` block and renders as `#D3D3D3` (grey).
// The user wants eaten tiles (`path` tiles) to be transparent.
// I will just change the `else` block to fill with a completely transparent color or skip rendering the fill entirely.

const oldTileRender = `              } else if (tile.state === 'neutral') {
                  ctx.fillStyle = '#808080'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
              } else { ctx.fillStyle = '#D3D3D3'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill(); }`;

const newTileRender = `              } else if (tile.state === 'neutral') {
                  ctx.fillStyle = '#808080'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();
              } else { 
                  // Eaten 'path' tiles are completely transparent
                  // We do not draw anything here!
              }`;

appContent = appContent.replace(oldTileRender, newTileRender);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Path tiles are now completely transparent.');
