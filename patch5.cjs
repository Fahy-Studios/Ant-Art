const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/#3f3f46/g, '#808080');

fs.writeFileSync('src/App.tsx', code);
