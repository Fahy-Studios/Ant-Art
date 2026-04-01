const fs = require('fs');
let code = fs.readFileSync('src/solver.ts', 'utf8');

// The solver logic still says (color === '' || color === '0') ? 'path' : 'colored'
// Let's change this to handle '0' as not path, or rather 'neutral' state. 
// Oh wait, PuzzleSolver uses 'path' | 'colored', if we map '0' to 'neutral', we should make sure the solver respects it. 

code = code.replace(
  "color => ({ color, state: (color === '' || color === '0') ? 'path' : 'colored' })",
  "color => ({ color, state: color === '' ? 'path' : (color === '0' ? 'neutral' : 'colored') as TileState })"
);
code = code.replace(
  "color => ({ color, state: (color === '' || color === '0') ? 'path' : 'colored' })",
  "color => ({ color, state: color === '' ? 'path' : (color === '0' ? 'neutral' : 'colored') as TileState })"
);

fs.writeFileSync('src/solver.ts', code);
