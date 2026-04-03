const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');
content = content.replace(/            }\n        }\n    }\n    \n    if \(targets\.length === 0\) return null;/g, `            }\n    }\n    \n    if (targets.length === 0) return null;`);
fs.writeFileSync('src/App.tsx', content);
