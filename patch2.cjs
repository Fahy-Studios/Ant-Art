const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  "if (oldColor !== '' && oldColor !== 'BLANK') {",
  "if (oldColor !== '' && oldColor !== 'BLANK' && oldColor !== '0') {"
);

fs.writeFileSync('src/App.tsx', code);
