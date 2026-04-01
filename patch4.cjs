const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Also make neutral darker in other parts where 'neutral' or '#dbeafe' was used if needed, 
// wait, the problem says "don't use any other color to it"

code = code.replace(
  "          } else { ctx.fillStyle = '#dbeafe'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill(); }",
  "          } else { ctx.fillStyle = '#3f3f46'; ctx.beginPath(); ctx.roundRect(px, py, CELL_SIZE, CELL_SIZE, radius); ctx.fill(); }"
);

fs.writeFileSync('src/App.tsx', code);
