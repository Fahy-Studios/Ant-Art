const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  "ctx.fillStyle = '#94a3b8';",
  "ctx.fillStyle = '#3f3f46';" // Dark grey instead of slate
);

fs.writeFileSync('src/App.tsx', code);
