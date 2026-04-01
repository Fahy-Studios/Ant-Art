const fs = require('fs');
let code = fs.readFileSync('src/solver.ts', 'utf8');

// Also update the win condition to ignore 'neutral' blocks:
code = code.replace(
  "return state.grid.every(row => row.every(tile => tile.state === 'path'));",
  "return state.grid.every(row => row.every(tile => tile.state === 'path' || tile.state === 'neutral'));"
);

fs.writeFileSync('src/solver.ts', code);
