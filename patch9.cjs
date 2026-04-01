const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Line 556 is the fallback for 'else', which currently is for 'path' state.
// In the current code:
// if (tile.state === 'colored') { ... } 
// else if (tile.state === 'empty') { ... } // truly blank slots
// else if (tile.state === 'neutral') { ... } // #808080
// else { ctx.fillStyle = '#808080'; ... } // The rest should be 'path' (the empty grids after clean)

code = code.replace(
  "} else { ctx.fillStyle = '#808080'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill(); }",
  "} else { ctx.fillStyle = '#D3D3D3'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill(); }"
);

fs.writeFileSync('src/App.tsx', code);
