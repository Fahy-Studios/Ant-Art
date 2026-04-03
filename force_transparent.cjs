const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, 'src', 'App.tsx');
let appContent = fs.readFileSync(appPath, 'utf-8');

// Ah, my previous string replacement failed because the indentation was slightly off or I didn't match the exact text.
// The code still literally says:
// `} else { ctx.fillStyle = '#D3D3D3'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill(); }`

// Let's do a much more aggressive regex replacement to guarantee it hits.
appContent = appContent.replace(
  /\} else \{ ctx\.fillStyle = '#D3D3D3'; ctx\.beginPath\(\); ctx\.roundRect\(px, py, CELL_SIZE, CELL_SIZE, radius\); ctx\.fill\(\); \}/g,
  `} else { /* Eaten tiles are transparent, draw nothing */ }`
);

// ALSO, look at the "empty" tiles (the completely blank spaces that start empty):
// `} else if (tile.state === 'empty') { ctx.fillStyle = 'rgba(219, 234, 254, 0.3)'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill();`
// They are filled with a slightly visible blue box. If eaten tiles are transparent, then empty tiles should probably also be perfectly transparent, otherwise it'll look weird when an ant eats a block next to an empty space.
appContent = appContent.replace(
  /\} else if \(tile\.state === 'empty'\) \{\s*\/\/ Draw nothing or a very subtle indicator for truly blank slots\s*ctx\.fillStyle = 'rgba\(219, 234, 254, 0\.3\)'; ctx\.beginPath\(\); ctx\.roundRect\(px, py, CELL_SIZE, CELL_SIZE, radius\); ctx\.fill\(\);\s*\}/g,
  `} else if (tile.state === 'empty') { /* Blank slots are completely transparent */ }`
);

fs.writeFileSync(appPath, appContent, 'utf-8');
console.log('Forced paths and empty tiles to be totally transparent.');
